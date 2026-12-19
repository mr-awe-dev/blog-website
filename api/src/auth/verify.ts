import { createRemoteJWKSet, jwtVerify } from "jose";
import { getEnv } from "../env";

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getJwks(url: string): ReturnType<typeof createRemoteJWKSet> {
  let jwks = jwksCache.get(url);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(url));
    jwksCache.set(url, jwks);
  }
  return jwks;
}

export function allowedIssuers(baseUrl: string): string[] {
  const trimmed = baseUrl.replace(/\/+$/, "");
  const issuers = new Set<string>();
  if (trimmed) issuers.add(trimmed);
  try {
    issuers.add(new URL(baseUrl).origin);
  } catch {
    return [...issuers];
  }
  return [...issuers];
}

export function isAllowedIssuer(issuer: unknown, baseUrl: string): boolean {
  return (
    typeof issuer === "string" && allowedIssuers(baseUrl).includes(issuer)
  );
}

export async function verifyToken(token: string): Promise<{ sub: string } | null> {
  const env = getEnv();
  try {
    const { payload } = await jwtVerify(token, getJwks(env.NEON_AUTH_JWKS_URL));
    if (!isAllowedIssuer(payload.iss, env.NEON_AUTH_BASE_URL)) {
      console.error("Token verification failed: unexpected issuer");
      return null;
    }
    return payload.sub ? { sub: payload.sub } : null;
  } catch (error) {
    console.error(
      "Token verification failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return null;
  }
}
