import { AuthClient } from "@supabase/auth-js";

const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const auth = new AuthClient({
  url: "https://api.vincentkle.com/auth/v1",
  headers: { apikey: key, Authorization: "Bearer " + key },
  flowType: "pkce",
  storageKey: "sandyscan-auth",
});

export async function signIn() {
  const { error } = await auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: location.origin + "/",
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw error;
}
