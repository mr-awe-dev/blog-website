import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import * as schema from "../../db/schema";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
} else if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
}
if (!process.env.NEON_AUTH_BASE_URL)
  process.env.NEON_AUTH_BASE_URL = "http://localhost:3000/auth";
if (!process.env.NEON_AUTH_JWKS_URL) {
  process.env.NEON_AUTH_JWKS_URL =
    "http://localhost:3000/auth/.well-known/jwks.json";
}

const { storageMock } = vi.hoisted(() => ({
  storageMock: {
    put: vi.fn(),
    delete: vi.fn(),
    publicUrl: vi.fn((key: string) => `https://storage.test/${key}`),
  },
}));

vi.mock("../../services/storage", () => ({ createStorage: () => storageMock }));
vi.mock("../../auth/verify", () => ({ verifyToken: vi.fn() }));

const { verifyToken } = await import("../../auth/verify");
const { default: app } = await import("../../index");

type MediaBody = {
  id: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
};
type ErrorBody = { error: { code: string; message: string } };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const pngBytes = (size = 64): Uint8Array => {
  const buf = new Uint8Array(size);
  buf.set(PNG_SIGNATURE);
  return buf;
};

const fileForm = (
  bytes: Uint8Array,
  filename: string,
  alt?: string,
): FormData => {
  const data = new FormData();
  data.append("file", new Blob([bytes]), filename);
  if (alt !== undefined) data.append("alt", alt);
  return data;
};

describe.skipIf(!testDatabaseUrl)("admin media endpoints", () => {
  const adminId = `test-admin-${randomUUID().slice(0, 8)}`;
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });
  const createdMediaIds: string[] = [];
  const createdArticleIds: string[] = [];

  const authHeaders = { Authorization: "Bearer admin-token" };
  const jsonHeaders = { "Content-Type": "application/json", ...authHeaders };
  const url = (path = "") => `/api/admin/media${path}`;

  const insertMedia = async (
    overrides: Partial<typeof schema.mediaAssets.$inferInsert> = {},
  ) => {
    const [row] = await db
      .insert(schema.mediaAssets)
      .values({
        bucket: "media",
        objectKey: `test/${randomUUID()}.png`,
        alt: "",
        mimeType: "image/png",
        sizeBytes: 64,
        ...overrides,
      })
      .returning();
    return row;
  };

  const insertArticleUsing = async (mediaId: string) => {
    const [row] = await db
      .insert(schema.articles)
      .values({
        slug: `media-ref-${randomUUID().slice(0, 8)}`,
        title: "Artikel media",
        thumbnailMediaId: mediaId,
      })
      .returning();
    createdArticleIds.push(row.id);
    return row;
  };

  beforeAll(async () => {
    await db
      .insert(schema.adminUsers)
      .values({ userId: adminId })
      .onConflictDoNothing();
  });

  afterAll(async () => {
    if (createdArticleIds.length > 0) {
      await db
        .delete(schema.articles)
        .where(inArray(schema.articles.id, createdArticleIds));
    }
    if (createdMediaIds.length > 0) {
      await db
        .delete(schema.mediaAssets)
        .where(inArray(schema.mediaAssets.id, createdMediaIds));
    }
    await db
      .delete(schema.adminUsers)
      .where(eq(schema.adminUsers.userId, adminId));
    await pool.end();
  });

  beforeEach(() => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: adminId });
    storageMock.put.mockClear();
    storageMock.delete.mockClear();
  });

  it("uploads a valid image, stores metadata and puts the object", async () => {
    const bytes = pngBytes();
    const res = await app.request(url(), {
      method: "POST",
      headers: authHeaders,
      body: fileForm(bytes, "photo.png", "Foto uji"),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { data: MediaBody };
    createdMediaIds.push(body.data.id);

    expect(body.data.mimeType).toBe("image/png");
    expect(body.data.sizeBytes).toBe(bytes.length);
    expect(body.data.publicUrl).toMatch(
      /^https:\/\/storage\.test\/media\/[0-9a-f-]{36}\.png$/,
    );

    const [row] = await db
      .select()
      .from(schema.mediaAssets)
      .where(eq(schema.mediaAssets.id, body.data.id));
    expect(row).toMatchObject({
      bucket: "media",
      alt: "Foto uji",
      mimeType: "image/png",
      sizeBytes: bytes.length,
      width: null,
      height: null,
    });
    expect(row.objectKey).toMatch(/^media\/[0-9a-f-]{36}\.png$/);
    expect(body.data.publicUrl).toBe(`https://storage.test/${row.objectKey}`);

    expect(storageMock.put).toHaveBeenCalledTimes(1);
    expect(storageMock.put).toHaveBeenCalledWith(
      row.objectKey,
      expect.any(Uint8Array),
      "image/png",
    );
  });

  it("rejects a file larger than 5 MB with 422 file_too_large", async () => {
    const res = await app.request(url(), {
      method: "POST",
      headers: authHeaders,
      body: fileForm(pngBytes(6 * 1024 * 1024), "big.png"),
    });
    expect(res.status).toBe(422);
    expect(((await res.json()) as ErrorBody).error.code).toBe("file_too_large");
    expect(storageMock.put).not.toHaveBeenCalled();
  });

  it("rejects a fake image with 422 invalid_type", async () => {
    const exe = Uint8Array.from([0x4d, 0x5a, 0x90, 0x00, 0x03]);
    const res = await app.request(url(), {
      method: "POST",
      headers: authHeaders,
      body: fileForm(exe, "malware.jpg"),
    });
    expect(res.status).toBe(422);
    expect(((await res.json()) as ErrorBody).error.code).toBe("invalid_type");
    expect(storageMock.put).not.toHaveBeenCalled();
  });

  it("rejects an SVG upload", async () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    const res = await app.request(url(), {
      method: "POST",
      headers: authHeaders,
      body: fileForm(svg, "logo.svg"),
    });
    expect(res.status).toBe(422);
    expect(((await res.json()) as ErrorBody).error.code).toBe("invalid_type");
    expect(storageMock.put).not.toHaveBeenCalled();
  });

  it("requires authentication", async () => {
    const list = await app.request(url());
    expect(list.status).toBe(401);
    expect(await list.json()).toMatchObject({
      error: { code: "unauthorized" },
    });

    const uploadRes = await app.request(url(), {
      method: "POST",
      body: fileForm(pngBytes(), "photo.png"),
    });
    expect(uploadRes.status).toBe(401);

    const del = await app.request(url(`/${randomUUID()}`), {
      method: "DELETE",
    });
    expect(del.status).toBe(401);
  });

  it("refuses to delete media referenced by an article with 409", async () => {
    const media = await insertMedia();
    createdMediaIds.push(media.id);
    await insertArticleUsing(media.id);

    const res = await app.request(url(`/${media.id}`), {
      method: "DELETE",
      headers: authHeaders,
    });
    expect(res.status).toBe(409);
    expect(((await res.json()) as ErrorBody).error.code).toBe("media_in_use");
    expect(storageMock.delete).not.toHaveBeenCalled();
  });

  it("deletes unused media and its object", async () => {
    const media = await insertMedia();

    const res = await app.request(url(`/${media.id}`), {
      method: "DELETE",
      headers: authHeaders,
    });
    expect(res.status).toBe(204);
    expect(storageMock.delete).toHaveBeenCalledWith(media.objectKey);
    const rows = await db
      .select()
      .from(schema.mediaAssets)
      .where(eq(schema.mediaAssets.id, media.id));
    expect(rows).toHaveLength(0);
  });

  it("updates the alt text", async () => {
    const media = await insertMedia();
    createdMediaIds.push(media.id);

    const res = await app.request(url(`/${media.id}`), {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ alt: "Alt baru" }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: { alt: string; publicUrl: string };
    };
    expect(body.data.alt).toBe("Alt baru");
    expect(body.data.publicUrl).toBe(`https://storage.test/${media.objectKey}`);

    const invalid = await app.request(url(`/${media.id}`), {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ alt: 123 }),
    });
    expect(invalid.status).toBe(422);

    const missing = await app.request(url(`/${randomUUID()}`), {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ alt: "Tidak ada" }),
    });
    expect(missing.status).toBe(404);
  });

  it("filters the list by usage", async () => {
    const unused = await insertMedia();
    const used = await insertMedia();
    createdMediaIds.push(unused.id, used.id);
    await insertArticleUsing(used.id);

    const unusedRes = await app.request(url("?usage=unused"), {
      headers: authHeaders,
    });
    expect(unusedRes.status).toBe(200);
    const unusedIds = (
      (await unusedRes.json()) as { data: Array<{ id: string }> }
    ).data.map((item) => item.id);
    expect(unusedIds).toContain(unused.id);
    expect(unusedIds).not.toContain(used.id);

    const allRes = await app.request(url(), { headers: authHeaders });
    expect(allRes.status).toBe(200);
    const allIds = (
      (await allRes.json()) as { data: Array<{ id: string }> }
    ).data.map((item) => item.id);
    expect(allIds).toEqual(expect.arrayContaining([unused.id, used.id]));

    const invalid = await app.request(url("?usage=bogus"), {
      headers: authHeaders,
    });
    expect(invalid.status).toBe(422);
  });
});
