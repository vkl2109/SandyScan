import createClient from "openapi-fetch";
import type { paths } from "./api.generated";
import { db } from "./auth";
export function clientFor(uid: string) {
  return createClient<paths>({
    baseUrl: "https://qpygzecioddopfvegved.supabase.co/functions/v1/api",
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
      return globalThis.fetch(
        new Request(request, { headers, redirect: "error" }),
      );
    },
  });
}

// Only for the opt-in legacy import. This transport never attaches Supabase credentials.
export function importRequest(input: URL|string, init: RequestInit){
 const url=new URL(input)
 if(!["https://identitytoolkit.googleapis.com","https://firestore.googleapis.com"].includes(url.origin))throw Error("Invalid import service")
 return globalThis.fetch(url,{...init,redirect:"error",cache:"no-store",credentials:"omit"})
}
