import { Hono } from "hono";
import { apiError, ok } from "./lib/http";
import { corsMiddleware } from "./middleware/cors";

const app = new Hono();

app.use("/api/*", corsMiddleware);

app.get("/api/health", () => ok({ ok: true }));

app.notFound((c) => apiError(c, 404, "not_found", "Route not found"));

app.onError((err, c) => {
  console.error(err);
  return apiError(c, 500, "internal", "Internal server error");
});

export default app;
