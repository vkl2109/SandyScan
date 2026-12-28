import { AuthClient } from "@supabase/auth-js";

const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const auth = new AuthClient({
  url: "https://api.vincentkle.com/auth/v1",
  headers: { apikey: key, Authorization: "Bearer " + key },
  flowType: "pkce",
  storageKey: "sandyscan-auth",
});

export async function signIn() {
  const production = location.origin === "https://sandyscan.vercel.app";
  const { data, error } = await auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: production
        ? "https://vincentkle.com/"
        : location.origin + "/",
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw error;
  if (!production) return location.assign(data.url);
  // Until the new origin is allowlisted, use the existing approved Google callback.
  // Only the public PKCE challenge travels to the portfolio. The verifier stays here.
  const challenge = new URL(data.url).searchParams.get("code_challenge");
  if (!challenge) throw Error("Missing challenge");
  location.assign("https://vincentkle.com/sandyscan-login#" + challenge);
}
