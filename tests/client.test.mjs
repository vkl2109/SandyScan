import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { auth } from "../src/auth";
import { codesFor } from "../src/data";
import { useAccount } from "../src/hooks/useAccount";
import { useCodes, useCodeActions } from "../src/hooks/useCodes";
import { webUrl } from "../src/components/utility/webUrl";
import { CodeForm } from "../src/components/CodeForm";
import { screen, fireEvent } from "@testing-library/dom";

vi.mock("../src/auth", () => ({
  auth: { getSession: vi.fn(), onAuthStateChange: vi.fn() },
}));
const uid = "account-a";
const code = {
  id: "11111111-1111-4111-8111-111111111111",
  color: "blue",
  link: "https://example.org",
  notes: "Test",
  name: "Trip",
};
const edits = { name: "Train", notes: "Test", color: "red" };
const session = { user: { id: uid, user_metadata: {} }, access_token: "token" };
const codes = codesFor(uid);
const requests = [
  ["GET", "", () => codes.list(), undefined, [code]],
  ["POST", "", () => codes.create(code), code, code],
  [
    "PATCH",
    "/" + code.id,
    () => codes.update({ id: code.id, body: edits }),
    edits,
    { ...code, ...edits },
  ],
  [
    "DELETE",
    "/" + code.id,
    () => codes.remove(code.id),
    undefined,
    { id: code.id },
  ],
];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root, cache;
beforeEach(() => {
  auth.getSession.mockResolvedValue({ data: { session } });
  vi.stubGlobal("fetch", vi.fn());
  cache = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
});
afterEach(() => {
  if (root) act(() => root.unmount());
  root = undefined;
  document.body.replaceChildren();
  cache.clear();
});
function render(child) {
  root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(h(QueryClientProvider, { client: cache }, child)));
}
test.each(requests)(
  "%s sends the authenticated typed request",
  async (method, path, run, body, expected) => {
    fetch.mockResolvedValue(Response.json(expected));
    expect(await run()).toEqual(expected);
    const [[request]] = fetch.mock.calls;
    expect(request.url).toBe(
      "https://api.vincentkle.com/sandyscan/codes" + path,
    );
    expect(request.method).toBe(method);
    expect(request.headers.get("authorization")).toBe("Bearer token");
    expect(request.headers.get("apikey")).toBe("fixture");
    expect(request.redirect).toBe("error");
    if (body) expect(await request.json()).toEqual(body);
  },
);
test.each(requests)(
  "%s preserves denied status without retries",
  async (_method, _path, run) => {
    fetch.mockResolvedValue(
      Response.json({ error: "Denied" }, { status: 403 }),
    );
    await expect(run()).rejects.toMatchObject({ status: 403 });
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
test.each([null, { ...session, user: { id: "account-b" } }])(
  "stale writes never leave the browser after account changes (%#)",
  async (changed) => {
    auth.getSession.mockResolvedValue({ data: { session: changed } });
    await expect(codes.remove(code.id)).rejects.toThrow("Session changed");
    expect(fetch).not.toHaveBeenCalled();
  },
);
test("signed out queries stay idle", async () => {
  function Guest() {
    useCodes("");
    return null;
  }
  render(h(Guest));
  expect(cache.isFetching()).toBe(0);
  expect(fetch).not.toHaveBeenCalled();
});
test("a successful mutation only invalidates its owner’s codes", async () => {
  let actions;
  function Editor() {
    actions = useCodeActions(uid);
    return null;
  }
  render(h(Editor));
  cache.setQueryData(["codes", uid], []);
  cache.setQueryData(["codes", "account-b"], []);
  fetch.mockResolvedValue(Response.json(code));
  await act(async () => {
    await actions.create.mutateAsync(code);
  });
  expect(cache.getQueryState(["codes", uid]).isInvalidated).toBe(true);
  expect(cache.getQueryState(["codes", "account-b"]).isInvalidated).toBe(false);
});
test("refresh retains cached codes, switching users clears them and unsubscribes on unmount", () => {
  let emit;
  const unsubscribe = vi.fn();
  auth.onAuthStateChange.mockImplementation((fn) => {
    emit = fn;
    return { data: { subscription: { unsubscribe } } };
  });
  function Viewer() {
    return useAccount().uid;
  }
  render(h(Viewer));
  act(() => emit("SIGNED_IN", session));
  cache.setQueryData(["codes", uid], [code]);
  act(() => emit("TOKEN_REFRESHED", session));
  expect(cache.getQueryData(["codes", uid])).toEqual([code]);
  act(() =>
    emit("SIGNED_IN", { user: { id: "account-b", user_metadata: {} } }),
  );
  expect(cache.getQueryData(["codes", uid])).toBeUndefined();
  expect(document.body.textContent).toBe("account-b");
  act(() => root.unmount());
  root = undefined;
  expect(unsubscribe).toHaveBeenCalledOnce();
});
test("edit reset restores the original name, notes and color", () => {
  render(h(CodeForm, { code, save: vi.fn(), busy: false }));
  const name = screen.getByLabelText("Name"),
    notes = screen.getByLabelText("Notes");
  act(() => {
    fireEvent.change(name, { target: { value: "Changed" } });
    fireEvent.change(notes, { target: { value: "Different" } });
    fireEvent.click(screen.getByRole("button", { name: "pink" }));
  });
  expect(name.value).toBe("Changed");
  act(() => fireEvent.click(screen.getByText("Reset")));
  expect(name.value).toBe(code.name);
  expect(notes.value).toBe(code.notes);
  expect(
    screen.getByRole("button", { name: "blue" }).getAttribute("aria-pressed"),
  ).toBe("true");
});
test.each([
  "javascript:alert(1)",
  "data:text/html,test",
  "plain text",
  "//example.org",
])("does not open QR payload %s as a web link", (value) =>
  expect(webUrl(value)).toBeUndefined(),
);
test("allows web links", () =>
  expect(webUrl(code.link)).toBe("https://example.org/"));
