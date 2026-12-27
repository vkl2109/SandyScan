import createClient from "openapi-fetch";
import type { paths } from "./api.generated";
import { db } from "./auth";
const apiOrigin = "https://api.vincentkle.com";
const directOrigin = "https://qpygzecioddopfvegved.supabase.co/functions/v1/api";
let readiness: Promise<boolean> | undefined;

// Decide before sending credentials or a write. Never replay a failed mutation.
async function send(request: Request, headers = request.headers) {
  readiness ??= globalThis.fetch(apiOrigin + "/ready.txt", {
    credentials: "omit", redirect: "error", signal: AbortSignal.timeout(2500),
  }).then(async response => response.ok && (await response.text()).trim() === "vincentkle-api-v1")
    .catch(() => false);
  if (await readiness) {
    return globalThis.fetch(new Request(request, { headers, redirect: "error" }));
  }
  return globalThis.fetch(directOrigin + request.url.slice(apiOrigin.length), {
    method: request.method, headers, signal: request.signal, redirect: "error",
    body: request.body ? await request.arrayBuffer() : undefined,
  });
}

export function clientFor(uid: string) {
  return createClient<paths>({
    baseUrl: apiOrigin,
    fetch: async (request) => {
      const {
        data: { session },
        error,
      } = await db.auth.getSession();
      if (error || !session || session.user.id !== uid)
        throw Error("Session changed");
      const headers = new Headers(request.headers);
      headers.set("Authorization", "Bearer " + session.access_token);
      headers.set("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
      return send(request, headers);
    },
  });
}

// Only for the opt-in legacy import. This transport never attaches Supabase credentials.
export function importRequest(input: URL|string, init: RequestInit){
 const url=new URL(input)
 if(!["https://identitytoolkit.googleapis.com","https://firestore.googleapis.com"].includes(url.origin))throw Error("Invalid import service")
 return globalThis.fetch(url,{...init,redirect:"error",cache:"no-store",credentials:"omit"})
}
