import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { GoogleProblem } from "@/lib/google-problems";
import { startSession } from "./auth";
import { usersCollection } from "./db";
import { createFirstAdmin, needsSetup } from "./users";

const COOKIE = "tws_google";
const COOKIE_PATH = "/api/auth/google";
const MINUTES = 10;

const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

export const googleReady = () => Boolean(clientId() && clientSecret());

const random = () => randomBytes(32).toString("base64url");

/** Google only accepts addresses registered for this client, so a forged host header gets nowhere */
async function callbackUrl() {
  const list = await headers();
  const origin =
    process.env.APP_URL?.replace(/\/+$/, "") ||
    `${list.get("x-forwarded-proto")?.split(",")[0] ?? "http"}://${list.get("x-forwarded-host") ?? list.get("host")}`;
  return `${origin}${COOKIE_PATH}/callback`;
}

/** Address of Google's sign-in page. The secrets that tie the answer to this browser stay in a cookie. */
export async function googleSignInUrl() {
  const [state, nonce, verifier] = [random(), random(), random()];
  const redirectUri = await callbackUrl();
  (await cookies()).set(COOKIE, [state, nonce, verifier].join("."), {
    httpOnly: true,
    sameSite: "lax",
    secure: redirectUri.startsWith("https:"),
    path: COOKIE_PATH,
    maxAge: MINUTES * 60,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: clientId(),
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  })}`;
}

type Claims = { iss?: string; aud?: string; exp?: number; nonce?: string; sub?: string; email?: string; email_verified?: boolean; name?: string };

async function exchange(code: string, verifier: string): Promise<Claims> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: clientId(),
      client_secret: clientSecret(),
      redirect_uri: await callbackUrl(),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google token endpoint answered ${response.status}`);
  const { id_token } = (await response.json()) as { id_token: string };
  // it came straight from Google over TLS, so its signature does not need checking (OpenID Connect Core 3.1.3.7)
  return JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString("utf8")) as Claims;
}

/** Signs in the staff member with this Google address. Returns what went wrong, or null. */
export async function finishGoogleSignIn(params: URLSearchParams): Promise<GoogleProblem | null> {
  const jar = await cookies();
  const [state, nonce, verifier] = (jar.get(COOKIE)?.value ?? "").split(".");
  jar.delete({ name: COOKIE, path: COOKIE_PATH });
  if (!googleReady()) return "off";
  if (params.get("error")) return "cancelled";
  const code = params.get("code");
  if (!code || !state || !nonce || !verifier || params.get("state") !== state) return "expired";

  try {
    const claims = await exchange(code, verifier);
    const trusted =
      (claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com") &&
      claims.aud === clientId() &&
      claims.nonce === nonce &&
      (claims.exp ?? 0) * 1000 > Date.now();
    if (!trusted || !claims.sub || !claims.email || claims.email_verified !== true) return "failed";

    const users = await usersCollection();
    const email = claims.email.toLowerCase();
    if (await needsSetup()) await createFirstAdmin({ name: claims.name?.trim() || email, email, googleSub: claims.sub });
    const user = await users.findOne({ email });
    if (!user) return "unknown";
    if (!user.active) return "suspended";
    // an address can be given to someone else later; Google's own account id cannot
    if (user.googleSub && user.googleSub !== claims.sub) return "changed";
    if (!user.googleSub) await users.updateOne({ _id: user._id }, { $set: { googleSub: claims.sub } });
    await startSession(user._id);
    return null;
  } catch (error) {
    console.error("[google]", error instanceof Error ? `${error.name}: ${error.message}` : error);
    return "failed";
  }
}
