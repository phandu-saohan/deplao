export interface SqliteStatementLike {
  run: (...params: any[]) => unknown;
  get: (...params: any[]) => any;
  all: (...params: any[]) => any[];
}

export interface SqliteDbLike {
  exec: (sql: string) => unknown;
  prepare: (sql: string) => SqliteStatementLike;
  transaction: <T extends (...args: any[]) => any>(fn: T) => T;
}

export interface SchemaMigration {
  id: string;
  description: string;
  up: (db: SqliteDbLike) => void;
}

export interface MigrationRunResult {
  applied: string[];
  skipped: string[];
}

export function ensureMigrationsTable(db: SqliteDbLike): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _schema_migrations (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL DEFAULT '',
      applied_at INTEGER NOT NULL
    )
  `);
}

export function getAppliedMigrationIds(db: SqliteDbLike): Set<string> {
  ensureMigrationsTable(db);
  const rows = db.prepare(`SELECT id FROM _schema_migrations ORDER BY applied_at ASC, id ASC`).all();
  return new Set(rows.map((r: any) => String(r.id)));
}

/**
 * Runs pending versioned migrations in order, wrapping each migration + its
 * `_schema_migrations` record inside a single SQLite transaction.
 */
export function runVersionedMigrations(
  db: SqliteDbLike,
  migrations: readonly SchemaMigration[],
  now: () => number = Date.now
): MigrationRunResult {
  const appliedSet = getAppliedMigrationIds(db);
  const applied: string[] = [];
  const skipped: string[] = [];

  for (const migration of migrations) {
    if (appliedSet.has(migration.id)) {
      skipped.push(migration.id);
      continue;
    }

    const applyOne = db.transaction(() => {
      migration.up(db);
      db.prepare(
        `INSERT INTO _schema_migrations (id, description, applied_at) VALUES (?, ?, ?)`
      ).run(migration.id, migration.description, now());
    });
    applyOne();
    appliedSet.add(migration.id);
    applied.push(migration.id);
  }

  return { applied, skipped };
}
