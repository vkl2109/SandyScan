import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { endpoints } from "./inventory.mjs";
const seen = new Set(),
  errors = [];
const id = "11111111-1111-4111-8111-111111111111";
const exp = Math.floor(Date.now() / 1000) + 3600;
const session = {
  user: {
    id,
    identities: [{ provider: "google", identity_data: { sub: "123" } }],
    email: "fixture@example.test",
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    role: "authenticated",
  },
  access_token:
    "eyJhbGciOiJIUzI1NiJ9." +
    Buffer.from(JSON.stringify({ sub: id, exp })).toString("base64url") +
    ".YWJj",
  refresh_token: "fixture",
  expires_at: exp,
  token_type: "bearer",
};
const server = await createServer({
  mode: "test",
  envDir: false,
  define: {
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify("fixture"),
  },
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
let browser, page;
try {
  await server.listen();
  const origin = server.resolvedUrls.local[0].replace(/\/$/, "");
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  const context = await browser.newContext({ serviceWorkers: "block" });
  page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (err) => errors.push(String(err)));
  const find = (s) => page.locator(s);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  let rows = [],
    fail = true;
  await page.routeWebSocket("**/*", (socket) => {
    if (new URL(socket.url()).host !== new URL(origin).host)
      errors.push("Unexpected external websocket");
  });
  await page.clock.install();
  await page.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (url.origin === origin) return route.continue();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "access-control-allow-headers": "authorization,apikey,content-type",
    };
    if (request.method() === "OPTIONS")
      return route.fulfill({ headers, status: 204 });
    if (
      url.origin !== "https://api.vincentkle.com" ||
      !url.pathname.startsWith("/sandyscan/")
    )
      return route.abort();
    assert.equal(
      request.headers().authorization,
      "Bearer " + session.access_token,
    );
    const key =
      request.method() +
      " " +
      url.pathname.slice(1).replace(/\/[a-f0-9-]{36}$/, "/:id");
    if (fail)
      return route.fulfill({ headers, status: 503, json: { error: "busy" } });
    let json = rows;
    if (request.method() === "POST") {
      const body = request.postDataJSON();
      assert.deepEqual(body, {
        id: body.id,
        name: "Trip",
        notes: "note",
        color: "blue",
        link: "https://example.org",
      });
      rows = [body];
      json = body;
    } else if (request.method() === "PATCH") {
      assert.deepEqual(request.postDataJSON(), {
        name: "Train",
        notes: "note",
        color: "blue",
      });
      rows = [{ ...rows[0], name: "Train" }];
      json = rows[0];
    } else if (request.method() === "DELETE") {
      assert.ok(url.pathname.endsWith(rows[0].id));
      json = { id: rows[0].id };
      rows = [];
    }
    seen.add(key);
    return route.fulfill({ headers, json });
  });
  await page.goto(origin);
  await page.getByText("Sign In for your codes...").waitFor();
  const title = page.getByRole("heading", {
    name: "Sandy Scan",
    includeHidden: true,
  });
  await title.waitFor({ state: "visible" });
  await page.setViewportSize({ width: 390, height: 844 });
  await title.waitFor({ state: "hidden" });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await click("Sign In");
  await page.getByRole("dialog").getByText("Save your codes!").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  const client = "17d3cc7e-06e8-4a8b-8917-7a736d816c15";
  const authorize = "https://auth.vincentkle.com/authorize";
  await page.route(authorize + "**", (route) =>
    route.fulfill({ body: "Consent" }),
  );
  async function begin() {
    await click("Sign In");
    const [request] = await Promise.all([
      page.waitForRequest(authorize + "**"),
      page
        .getByRole("dialog")
        .getByRole("button", { name: "Sign In", exact: true })
        .click(),
    ]);
    await page.waitForURL(authorize + "**");
    const params = new URL(request.url()).searchParams;
    assert.equal(params.get("redirect_uri"), origin + "/");
    assert.equal(params.get("client_id"), client);
    assert.equal(params.get("code_challenge_method"), "S256");
    assert.ok(params.get("state") && params.get("nonce"));
    return params;
  }
  let grants = 0;
  const params = await begin();
  await page.route("https://auth.vincentkle.com/token", async (route) => {
    const body = new URLSearchParams(route.request().postData());
    assert.equal(body.get("client_id"), client);
    assert.equal(body.has("client_secret"), false);
    const headers = { "access-control-allow-origin": origin };
    grants++;
    if (body.get("grant_type") === "refresh_token") {
      assert.equal(body.get("refresh_token"), "fixture");
      return route.fulfill({
        headers,
        json: { ...session, expires_in: 3600, refresh_token: "rotated" },
      });
    }
    assert.equal(body.get("code"), "fixture");
    assert.equal(
      createHash("sha256")
        .update(body.get("code_verifier"))
        .digest("base64url"),
      params.get("code_challenge"),
    );
    const part = (obj) =>
      Buffer.from(JSON.stringify(obj)).toString("base64url");
    const claims = {
      sub: id,
      aud: client,
      nonce: params.get("nonce"),
      exp,
      iat: exp - 3600,
      iss: "https://qpygzecioddopfvegved.supabase.co/auth/v1",
    };
    const id_token = part({ alg: "ES256" }) + "." + part(claims) + ".YWJj";
    return route.fulfill({
      headers,
      json: { ...session, id_token, expires_in: 30 },
    });
  });
  await page.goto(origin + "/?code=fixture&state=" + params.get("state"));
  await page.getByText("Retry loading codes").waitFor();
  assert.equal(grants, 2);
  assert.equal(page.url(), origin + "/");
  fail = false;
  await click("Retry loading codes");
  await page.getByText("No codes found").waitFor();
  // An edit from another device appears on the next foreground poll.
  rows = [
    {
      id,
      name: "Remote update",
      link: "https://example.org",
      color: "blue",
      notes: "",
    },
  ];
  await page.clock.fastForward(30_001);
  await page.getByText("Remote update", { exact: true }).waitFor();
  rows = [];
  await page.clock.fastForward(30_001);
  await page.getByText("No codes found").waitFor();
  await click("Add Code");
  assert.ok(await page.locator('input[type="file"]').isHidden());
  await page.evaluate(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          throw new Error("Denied");
        },
      },
    });
  });
  await click("Scan");
  await page.getByText(/Camera unavailable/).waitFor();
  await click("Close camera");
  await page.evaluate(() => {
    window.streams = [];
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = document.createElement("canvas").captureStream();
      window.streams.push(stream);
      return stream;
    };
  });
  await click("Scan");
  await page.waitForFunction(() => document.querySelector("video")?.srcObject);
  await page.getByRole("slider").press("End");
  assert.equal(
    await page.locator("video").evaluate((v) => v.style.transform),
    "scale(5)",
  );
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => window.streams.length > 0 && window.streams.every((s) => !s.active),
  );
  await click("Generate");
  await page.getByPlaceholder("link").fill("https://example.org");
  await page.getByRole("dialog").getByText("Generate").click();
  await page.getByPlaceholder("name").fill("Trip");
  await page.getByPlaceholder("notes").fill("note");
  fail = true;
  await click("Save Code");
  await page.getByText("Please try again", { exact: true }).waitFor();
  assert.equal(await page.getByPlaceholder("name").inputValue(), "Trip");
  fail = false;
  await click("Save Code");
  await page.getByText("Trip", { exact: true }).click();
  assert.equal(
    await page.getByRole("link", { name: "Open" }).getAttribute("href"),
    "https://example.org/",
  );
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value) => {
          window.copied = value;
        },
      },
    });
    navigator.share = async (payload) => {
      window.shared = payload;
    };
  });
  await click("Copy");
  await page.getByText("Copied", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.copied), "https://example.org");
  await click("View code");
  await click("Share");
  assert.equal(
    await page.evaluate(() => window.shared.url),
    "https://example.org/",
  );
  const downloading = page.waitForEvent("download");
  await click("Save");
  const download = await downloading;
  assert.equal(download.suggestedFilename(), "qr-code.png");
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    window.copied = null;
  });
  const chooser = page.waitForEvent("filechooser");
  await click("Upload");
  await (
    await chooser
  ).setFiles({
    name: "qr-code.png",
    mimeType: "image/png",
    buffer: await readFile(await download.path()),
  });
  await page.getByRole("button", { name: "Clear", exact: true }).waitFor();
  await page.getByRole("button", { name: "Copy", exact: true }).first().click();
  assert.equal(await page.evaluate(() => window.copied), "https://example.org");
  await click("Clear");
  await page.getByPlaceholder("search").fill("no match");
  await page.getByText("No codes found").waitFor();
  await click("blue");
  await page.getByText("Trip", { exact: true }).waitFor();
  await click("blue");
  await page.getByPlaceholder("search").fill("tR");
  await page.getByText("Trip", { exact: true }).waitFor();
  await page.getByPlaceholder("search").fill("");
  await click("Edit code");
  await page.getByPlaceholder("name").fill("Train");
  await click("Update");
  await page.getByText("Train", { exact: true }).waitFor();
  await click("Delete code");
  await click("Back");
  assert.equal(rows.length, 1);
  await click("Delete code");
  await page.getByRole("dialog").getByText("Delete", { exact: true }).click();
  await page.getByText("No codes found").waitFor();
  assert.equal(rows.length, 0);
  rows = [
    {
      id,
      name: "Trip",
      link: "https://example.org",
      color: "blue",
      notes: "note",
    },
  ];
  await page.clock.fastForward(30_001);
  await page.getByText("Trip", { exact: true }).waitFor();
  const other = await page.context().newPage();
  await other.route("**/*", (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
  await other.goto(origin);
  await other.evaluate(() => localStorage.removeItem("sandyscan-auth"));
  await other.close();
  await page.getByText("Sign In for your codes...").waitFor();
  assert.equal(await page.getByText("Trip", { exact: true }).count(), 0);
  assert.equal(await page.locator("header").count(), 1);
  assert.equal(await page.locator("main").count(), 1);
  await begin();
  await page.goto(origin + "/?code=fixture&state=unrelated");
  await page.getByText(/Sign-in was cancelled/).waitFor();
  assert.equal(grants, 2);
  const denied = await begin();
  await page.goto(
    origin + "/?error=access_denied&state=" + denied.get("state"),
  );
  await page.getByText(/Sign-in was cancelled/).waitFor();
  assert.equal(grants, 2);
  assert.deepEqual(seen, endpoints);
  assert.deepEqual(errors, []);
  console.log("Browser coverage", JSON.stringify([...seen].sort()));
} catch (e) {
  console.error(
    errors,
    await page
      ?.locator("body")
      .innerText({ timeout: 1000 })
      .catch(() => ""),
  );
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
