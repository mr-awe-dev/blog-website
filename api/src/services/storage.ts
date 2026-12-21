import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getEnv } from "../env";
import { mediaUrl } from "../lib/media-url";

export interface StorageService {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): string;
}

const CACHE_CONTROL = "public, max-age=31536000, immutable";

let warnedMissingEndpoint = false;

export function createStorage(): StorageService {
  const env = getEnv();
  if (!env.AWS_ENDPOINT_URL_S3 && !warnedMissingEndpoint) {
    warnedMissingEndpoint = true;
    console.warn(
      "AWS_ENDPOINT_URL_S3 is not set; S3 requests will use the default AWS endpoint",
    );
  }
  const client = new S3Client({
    region: env.AWS_REGION ?? "us-east-1",
    endpoint: env.AWS_ENDPOINT_URL_S3,
    forcePathStyle: true,
  });
  const bucket = env.MEDIA_BUCKET;

  return {
    async put(key, body, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: CACHE_CONTROL,
        }),
      );
    },
    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
    publicUrl(key) {
      return mediaUrl(key) ?? "";
    },
  };
}
