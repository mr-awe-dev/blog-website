import { defineConfig } from "@neon/config/v1";

// Seeded by `neon config init --from-branch` from production.
// The AI Gateway is not readable from a branch (always available, credential-gated), so add
// `aiGateway: true` if the policy should declare it.
export default defineConfig({
  preview: {
    realtime: true,
  },
  auth: true,
  buckets: {
    uploads: { access: "private" },
    media: { access: "public_read" },
  },
  functions: {
    agrobcms: {
      name: "AgroB CMS API",
      source: "api/src/index.ts",
      env: {
        ALLOWED_ORIGINS: { value: process.env.ALLOWED_ORIGINS, required: true },
        MEDIA_BUCKET: { value: process.env.MEDIA_BUCKET, required: true },
      },
    },
  },
});
