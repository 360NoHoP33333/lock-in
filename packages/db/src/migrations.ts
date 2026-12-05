import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Migration {
  name: string;
  sql: string;
}

/**
 * Migrations are plain SQL applied in filename order. No ORM owns the schema,
 * and no migration is generated: what is reviewed is what runs.
 */
export function loadMigrations(directory: string): Migration[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => ({ name: file, sql: readFileSync(join(directory, file), "utf8") }));
}
