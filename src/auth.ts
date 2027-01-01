import * as oauth from "oauth4webapi";

const host = "https://auth.vincentkle.com";
const server = {
  issuer: "https://qpygzecioddopfvegved.supabase.co/auth/v1",
  token_endpoint: host + "/token",
};
const client = {
  client_id: "17d3cc7e-06e8-4a8b-8917-7a736d816c15",
  id_token_signed_response_alg: "ES256",
};
const redirect = location.origin + "/";
const key = "sandyscan-auth";
const pending = key + "-pending";
type Session = {
  client: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: {
    id: string;
    user_metadata: { full_name: string; avatar_url: string };
  };
};

export async function signIn() {
  const verifier = oauth.generateRandomCodeVerifier();
  const state = oauth.generateRandomState();
  const nonce = oauth.generateRandomNonce();
  const params = new URLSearchParams({
    client_id: client.client_id,
    redirect_uri: redirect,
    response_type: "code",
    scope: "openid profile offline_access",
    code_challenge_method: "S256",
    code_challenge: await oauth.calculatePKCECodeChallenge(verifier),
    state,
    nonce,
  });
  sessionStorage.setItem(
    pending,
    JSON.stringify({ verifier, state, nonce, at: Date.now() }),
  );
  location.assign(host + "/authorize?" + params);
}

function read(): Session | null {
  const session = JSON.parse(localStorage.getItem(key) || "null");
  // Never submit legacy Google refresh tokens to the OAuth client endpoint.
  return session?.client === client.client_id ? session : null;
}
type Listener = (event: string, session: Session | null) => void;
const listeners = new Set<Listener>();
function notify(session: Session | null) {
  for (const listener of listeners)
    listener(session ? "SIGNED_IN" : "SIGNED_OUT", session);
}
function save(session: Session | null) {
  if (session) localStorage.setItem(key, JSON.stringify(session));
  else localStorage.removeItem(key);
  notify(session);
  return session;
}
window.addEventListener("storage", (event) => {
  if (event.key === key || event.key === null) notify(read());
});

function store(tokens: oauth.TokenEndpointResponse, previous?: Session) {
  const claims = oauth.getValidatedIdTokenClaims(tokens);
  const refresh = tokens.refresh_token ?? previous?.refresh_token;
  if (
    !refresh ||
    !tokens.expires_in ||
    (previous && claims && claims.sub !== previous.user.id)
  )
    throw Error("Invalid session");
  const user =
    previous?.user ??
    (claims && {
      id: claims.sub,
      user_metadata: {
        full_name: typeof claims.name === "string" ? claims.name : "",
        avatar_url: typeof claims.picture === "string" ? claims.picture : "",
      },
    });
  if (!user) throw Error("Missing identity");
  return save({
    client: client.client_id,
    user,
    access_token: tokens.access_token,
    refresh_token: refresh,
    expires_at: Date.now() / 1000 + tokens.expires_in,
  });
}

async function callback() {
  const url = new URL(location.href);
  if (!url.searchParams.has("code") && !url.searchParams.has("error")) return;
  history.replaceState(history.state, "", "/");
  const attempt = JSON.parse(sessionStorage.getItem(pending) || "null");
  if (!attempt || Date.now() - attempt.at > 600000)
    throw Error("Expired login");
  sessionStorage.removeItem(pending);
  const params = oauth.validateAuthResponse(server, client, url, attempt.state);
  await navigator.locks.request(key, async () => {
    const response = await oauth.authorizationCodeGrantRequest(
      server,
      client,
      oauth.None(),
      params,
      redirect,
      attempt.verifier,
      { signal: AbortSignal.timeout(15000) },
    );
    store(
      await oauth.processAuthorizationCodeResponse(server, client, response, {
        expectedNonce: attempt.nonce,
        requireIdToken: true,
      }),
    );
  });
}
export const ready = callback().then(
  () => true,
  () => false,
);

async function current() {
  await ready;
  // Serialize rotating refresh tokens across tabs and concurrent API requests.
  return navigator.locks.request(key, async () => {
    const session = read();
    if (!session || session.expires_at > Date.now() / 1000 + 60) return session;
    try {
      const response = await oauth.refreshTokenGrantRequest(
        server,
        client,
        oauth.None(),
        session.refresh_token,
        { signal: AbortSignal.timeout(15000) },
      );
      return store(
        await oauth.processRefreshTokenResponse(server, client, response),
        session,
      );
    } catch (error) {
      if (
        error instanceof oauth.ResponseBodyError &&
        error.error === "invalid_grant"
      )
        return save(null);
      throw error;
    }
  });
}

export const auth = {
  async getSession() {
    return { data: { session: await current() } };
  },
  onAuthStateChange(listener: Listener) {
    listeners.add(listener);
    listener("INITIAL_SESSION", read());
    return {
      data: {
        subscription: {
          unsubscribe() {
            listeners.delete(listener);
          },
        },
      },
    };
  },
  async signOut() {
    sessionStorage.removeItem(pending);
    await navigator.locks.request(key, () => save(null));
  },
};
