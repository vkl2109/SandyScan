import { importRequest } from "./api";
// Optional read-only import for existing Google users. Never request a new
// Firebase account, persist tokens here, or accept a caller-supplied Firebase UID.
import { db } from "./auth";
import type { Code } from "./data";
import { ColorMap } from "./components/utility/Constants";
const key = import.meta.env.VITE_LEGACY_IMPORT_KEY;
export const canImport = Boolean(key);
type Document = {
  name: string;
  fields: Record<string, { stringValue: string }>;
};
export async function legacyCodes(uid: string) {
  const {
    data: { session },
  } = await db.auth.getSession();
  const google = session?.user.identities?.find((i) => i.provider === "google")
    ?.identity_data?.sub;
  if (!session?.provider_token || session.user.id !== uid || !google)
    throw Error("Sign in again with Google to import codes.");
  const response = await importRequest(
    "https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=" +
      encodeURIComponent(key),
    {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestUri: location.origin + "/",
        autoCreate: false,
        returnSecureToken: true,
        postBody: new URLSearchParams({
          providerId: "google.com",
          access_token: session.provider_token,
        }).toString(),
      }),
    },
  );
  const account = await response.json();
  if (
    !response.ok ||
    !account.idToken ||
    !account.localId ||
    account.providerId !== "google.com" ||
    account.federatedId?.split("/").pop() !== google
  )
    throw Error("Old account unavailable");
  const codes: Code[] = [];
  let token = "";
  do {
    const url = new URL(
      "https://firestore.googleapis.com/v1/projects/sandy-scan/databases/(default)/documents/users/" +
        encodeURIComponent(account.localId) +
        "/codes",
    );
    if (token) url.searchParams.set("pageToken", token);
    const page = await importRequest(url, {
      redirect: "error",
      cache: "no-store",
      headers: { Authorization: "Bearer " + account.idToken },
    });
    if (!page.ok) throw Error("Import unavailable");
    const result: { documents?: Document[]; nextPageToken?: string } =
      await page.json();
    for (const doc of result.documents ?? []) {
      const id = doc.name.split("/").pop();
      const fields = doc.fields,
        color = fields.color?.stringValue ?? "blue";
      if (!id || !Object.prototype.hasOwnProperty.call(ColorMap, color)) throw Error("Invalid code");
      codes.push({
        id,
        name: fields.name.stringValue,
        link: fields.link.stringValue,
        notes: fields.notes?.stringValue ?? "",
        color: color as Code["color"],
      });
    }
    token = result.nextPageToken ?? "";
  } while (token);
  return codes;
}
