import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type * as schema from "../db/schema";

export type OrderableTable = PgTable & {
  id: PgColumn;
  sortOrder: PgColumn;
  updatedAt: PgColumn;
};

export class ReorderMismatchError extends Error {
  constructor() {
    super("ids must match exactly the existing ids of the collection");
    this.name = "ReorderMismatchError";
  }
}

export async function reorderCollection(
  db: NodePgDatabase<typeof schema>,
  table: OrderableTable,
  ids: string[],
): Promise<void> {
  const rows = await db.select({ id: table.id }).from(table);
  const existing = new Set(rows.map((row) => String(row.id)));
  const provided = new Set(ids);
  const matches =
    provided.size === ids.length &&
    ids.length === existing.size &&
    ids.every((id) => existing.has(id));
  if (!matches) throw new ReorderMismatchError();

  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(table)
        .set({ sortOrder: index, updatedAt: new Date() })
        .where(eq(table.id, id));
    }
  });
}
