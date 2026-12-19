import { Hono } from "hono";
import { apiError, ok } from "./lib/http";
import { corsMiddleware } from "./middleware/cors";
import { adminAuthRoutes } from "./routes/admin-auth";
import { adminCollectionRoutes } from "./routes/admin/collections";
import { adminSettingsRoutes } from "./routes/admin/settings";
import { publicRoutes } from "./routes/public";

const app = new Hono();

app.use("/api/*", corsMiddleware);

app.get("/api/health", () => ok({ ok: true }));

app.route("/api/admin", adminAuthRoutes);
app.route("/api/admin", adminCollectionRoutes);
app.route("/api/admin/settings", adminSettingsRoutes);
app.route("/api/public", publicRoutes);

app.notFound((c) => apiError(c, 404, "not_found", "Route not found"));

app.onError((err, c) => {
  console.error(err);
  return apiError(c, 500, "internal", "Internal server error");
});

export default app;
