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

export async function verifyToken(token: string): Promise<{ sub: string } | null> {
  const env = getEnv();
  try {
    const { payload } = await jwtVerify(token, getJwks(env.NEON_AUTH_JWKS_URL), {
      issuer: new URL(env.NEON_AUTH_BASE_URL).origin,
    });
    return payload.sub ? { sub: payload.sub } : null;
  } catch {
    return null;
  }
}
