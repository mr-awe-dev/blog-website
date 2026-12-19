import { getEnv } from "../env";

export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  const env = getEnv();
  if (!env.AWS_ENDPOINT_URL_S3) return null;
  const endpoint = env.AWS_ENDPOINT_URL_S3.replace(/\/+$/, "");
  const objectKey = key.replace(/^\/+/, "");
  return `${endpoint}/${env.MEDIA_BUCKET}/${objectKey}`;
}
