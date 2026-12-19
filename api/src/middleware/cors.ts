import { cors } from "hono/cors";
import { getEnv } from "../env";

export const corsMiddleware = cors({
  origin: (origin) => {
    const allowedOrigins = getEnv()
      .ALLOWED_ORIGINS.split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    return allowedOrigins.includes(origin) ? origin : null;
  },
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
});
