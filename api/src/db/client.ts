import { attachDatabasePool } from "@neon/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "../env";
import * as schema from "./schema";

const pool = new Pool({ connectionString: getEnv().DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const db = drizzle(pool, { schema });

export function getDb(): NodePgDatabase<typeof schema> {
  return db;
}
