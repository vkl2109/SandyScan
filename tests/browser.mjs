import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { endpoints } from "./inventory.mjs";
const seen = new Set(),
  errors = [];
const id = "11111111-1111-4111-8111-111111111111";
const exp = Math.floor(Date.now() / 1000) + 3600;
const session = {
  provider_token: "google-test",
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
    "import.meta.env.VITE_LEGACY_IMPORT_KEY": JSON.stringify("fixture"),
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
  page = await browser.newPage({ serviceWorkers: "block" });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (err) => errors.push(String(err)));
  const find = (s) => page.locator(s);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  let rows = [],
    fail = true;
  await page.routeWebSocket("**/*", socket => {
    if (new URL(socket.url()).host !== new URL(origin).host) errors.push("Unexpected external websocket");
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
    if (url.hostname === "identitytoolkit.googleapis.com") {
      assert.equal(request.postDataJSON().autoCreate, false);
      return route.fulfill({
        headers,
        json: {
          idToken: "legacy",
          providerId: "google.com",
          federatedId: "https://accounts.google.com/123",
          localId: "old",
        },
      });
    }
    if (url.hostname === "firestore.googleapis.com") {
      assert.equal(request.headers().authorization, "Bearer legacy");
      assert.ok(url.pathname.endsWith("/users/old/codes"));
      const fields = Object.fromEntries(
        Object.entries({
          name: "Trip",
          link: "https://example.org",
          notes: "note",
          color: "blue",
        }).map(([k, v]) => [k, { stringValue: v }]),
      );
      return route.fulfill({
        headers,
        json: { documents: [{ name: "codes/" + id, fields }] },
      });
    }
    if (url.origin !== "https://api.vincentkle.com" || !url.pathname.startsWith("/sandyscan/"))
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
  await page.evaluate(
    (s) => localStorage.setItem("sandyscan-auth", JSON.stringify(s)),
    session,
  );
  await page.reload();
  await page.getByText("Retry loading codes").waitFor();
  fail = false;
  await click("Retry loading codes");
  await page.getByText("No codes found").waitFor();
  // An edit from another device appears on the next foreground poll.
  rows = [{ id, name: "Remote update", link: "https://example.org", color: "blue", notes: "" }];
  await page.clock.fastForward(30_001);
  await page.getByText("Remote update", { exact: true }).waitFor();
  rows = [];
  await page.clock.fastForward(30_001);
  await page.getByText("No codes found").waitFor();
  await click("Add Code");
  await click("Generate");
  await page.getByPlaceholder("link").fill("https://example.org");
  await page.getByRole("dialog").getByText("Generate").click();
  await page.getByPlaceholder("name").fill("Trip");
  await page.getByPlaceholder("notes").fill("note");
  await click("Save Code");
  await page.getByText("Trip", { exact: true }).click();
  await click("Edit code");
  await page.getByPlaceholder("name").fill("Train");
  await click("Update");
  await page.getByText("Train", { exact: true }).waitFor();
  await click("Delete code");
  await page.getByRole("dialog").getByText("Delete", { exact: true }).click();
  await page.getByText("No codes found").waitFor();
  assert.equal(rows.length, 0);
  await click("Import previous SandyScan codes");
  await page.getByText("Imported 1 code").waitFor();
  await click("Import previous SandyScan codes");
  await page.getByText("Imported 0 codes").waitFor();
  await page.evaluate(() => {
    const channel = new BroadcastChannel("sandyscan-auth");
    channel.postMessage({ event: "SIGNED_OUT", session: null });
    channel.close();
  });
  await page.getByText("Sign In for your codes...").waitFor();
  assert.equal(await page.getByText("Trip", { exact: true }).count(), 0);
  const signIn = await page.evaluate(async () => {
    const mod = await import("/src/auth.ts");
    const auth = mod.auth ?? mod.db.auth;
    const { data, error } = await auth.signInWithOAuth({
      provider: "google", options: { skipBrowserRedirect: true, redirectTo: location.origin + "/" },
    });
    if (error) throw error;
    const url = new URL(data.url);
    return [url.origin, url.pathname, url.searchParams.get("code_challenge_method")];
  });
  assert.deepEqual(signIn, ["https://api.vincentkle.com", "/auth/v1/authorize", "s256"]);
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
