import { randomUUID } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { getDb } from "../../db/client";
import {
  articles,
  faqs,
  heroSlides,
  mediaAssets,
  pages,
  siteSettings,
} from "../../db/schema";
import { getEnv } from "../../env";
import { apiError, ok } from "../../lib/http";
import { requireAdmin, type AdminEnv } from "../../middleware/require-admin";
import { detectImageType, type ImageMimeType } from "../../services/image-type";
import { createStorage, type StorageService } from "../../services/storage";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<ImageMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

let storage: StorageService | null = null;

function getStorage(): StorageService {
  if (!storage) storage = createStorage();
  return storage;
}

function validationError(c: Context, error: z.ZodError): Response {
  const fields = [
    ...new Set(error.issues.map((issue) => issue.path.join(".") || "body")),
  ];
  return apiError(
    c,
    422,
    "validation_error",
    `Invalid fields: ${fields.join(", ")}`,
  );
}

function validId(c: Context): string | null {
  const id = c.req.param("id") ?? "";
  return z.uuid().safeParse(id).success ? id : null;
}

const notFound = (c: Context) =>
  apiError(c, 404, "not_found", "Media not found");

const inUse = (c: Context) =>
  apiError(c, 409, "media_in_use", "Media is still used by content");

function isForeignKeyViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; current && depth < 3; depth += 1) {
    if (
      typeof current === "object" &&
      (current as { code?: unknown }).code === "23503"
    ) {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

async function referencedMediaIds(): Promise<Set<string>> {
  const db = getDb();
  const groups = await Promise.all([
    db.selectDistinct({ id: articles.thumbnailMediaId }).from(articles),
    db.selectDistinct({ id: heroSlides.mediaId }).from(heroSlides),
    db.selectDistinct({ id: pages.ogMediaId }).from(pages),
    db.selectDistinct({ id: faqs.mediaId }).from(faqs),
    db.selectDistinct({ id: siteSettings.logoMediaId }).from(siteSettings),
    db.selectDistinct({ id: siteSettings.faviconMediaId }).from(siteSettings),
    db.selectDistinct({ id: siteSettings.ogMediaId }).from(siteSettings),
  ]);
  const ids = new Set<string>();
  for (const group of groups) {
    for (const row of group) {
      if (row.id) ids.add(row.id);
    }
  }
  return ids;
}

const listQuerySchema = z.object({
  usage: z.enum(["all", "unused"]).default("all"),
});

const altSchema = z.object({ alt: z.string() });

export const adminMediaRoutes = new Hono<AdminEnv>();

adminMediaRoutes.use("*", requireAdmin);

adminMediaRoutes.get("/", async (c) => {
  const parsed = listQuerySchema.safeParse(c.req.query());
  if (!parsed.success) return validationError(c, parsed.error);
  const rows = await getDb()
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id));
  const referenced =
    parsed.data.usage === "unused" ? await referencedMediaIds() : null;
  const items = (
    referenced ? rows.filter((row) => !referenced.has(row.id)) : rows
  ).map((row) => ({
    ...row,
    publicUrl: getStorage().publicUrl(row.objectKey),
  }));
  return ok(items);
});

adminMediaRoutes.post("/", async (c) => {
  const body = await c.req.parseBody().catch(() => null);
  const file = body?.file;
  if (!file || Array.isArray(file) || !(file instanceof File)) {
    return apiError(c, 422, "validation_error", "Invalid fields: file");
  }
  const altRaw = body?.alt;
  if (altRaw !== undefined && typeof altRaw !== "string") {
    return apiError(c, 422, "validation_error", "Invalid fields: alt");
  }
  if (file.size > MAX_FILE_BYTES) {
    return apiError(c, 422, "file_too_large", "File must not exceed 5 MB");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImageType(bytes);
  if (!mimeType) {
    return apiError(
      c,
      422,
      "invalid_type",
      "Only JPEG, PNG, WebP, AVIF and GIF images are allowed",
    );
  }
  const key = `media/${randomUUID()}.${EXTENSIONS[mimeType]}`;
  const storageService = getStorage();
  await storageService.put(key, bytes, mimeType);
  try {
    const [row] = await getDb()
      .insert(mediaAssets)
      .values({
        bucket: getEnv().MEDIA_BUCKET,
        objectKey: key,
        alt: altRaw ?? "",
        mimeType,
        sizeBytes: bytes.length,
      })
      .returning();
    return c.json(
      {
        data: {
          id: row.id,
          publicUrl: storageService.publicUrl(key),
          mimeType,
          sizeBytes: bytes.length,
        },
      },
      201,
    );
  } catch (error) {
    await storageService.delete(key).catch(() => undefined);
    throw error;
  }
});

adminMediaRoutes.patch("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const parsed = altSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return validationError(c, parsed.error);
  const [row] = await getDb()
    .update(mediaAssets)
    .set({ alt: parsed.data.alt })
    .where(eq(mediaAssets.id, id))
    .returning();
  if (!row) return notFound(c);
  return ok({ ...row, publicUrl: getStorage().publicUrl(row.objectKey) });
});

adminMediaRoutes.delete("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  if ((await referencedMediaIds()).has(id)) return inUse(c);
  let row: typeof mediaAssets.$inferSelect | undefined;
  try {
    [row] = await getDb()
      .delete(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .returning();
  } catch (error) {
    if (isForeignKeyViolation(error)) return inUse(c);
    throw error;
  }
  if (!row) return notFound(c);
  try {
    await getStorage().delete(row.objectKey);
  } catch (error) {
    console.warn("Failed to delete media object", row.objectKey, error);
  }
  return c.body(null, 204);
});
