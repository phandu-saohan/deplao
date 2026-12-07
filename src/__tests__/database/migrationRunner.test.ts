import {
  getAppliedMigrationIds,
  runVersionedMigrations,
  type SchemaMigration,
  type SqliteDbLike,
} from '../../services/database/migrations/migrationRunner';

function createInMemoryMigrationDb(): SqliteDbLike {
  const rows = new Map<string, { id: string; description: string; applied_at: number }>();
  return {
    exec: () => {},
    prepare: (sql: string) => ({
      run: (...params: any[]) => {
        if (sql.includes('INSERT INTO _schema_migrations')) {
          const [id, description, applied_at] = params;
          rows.set(id, { id, description, applied_at });
        }
      },
      get: () => null,
      all: () => [...rows.values()],
    }),
    transaction: (fn) => fn,
  };
}

describe('migrationRunner', () => {
  it('applies pending migrations once in order and skips already-applied ones', () => {
    const db = createInMemoryMigrationDb();
    const order: string[] = [];

    const migrations: SchemaMigration[] = [
      { id: '001_init', description: 'Initial', up: () => order.push('001') },
      { id: '002_idx', description: 'Indexes', up: () => order.push('002') },
    ];

    const first = runVersionedMigrations(db, migrations, () => 1000);
    expect(first).toEqual({ applied: ['001_init', '002_idx'], skipped: [] });
    expect(order).toEqual(['001', '002']);
    expect([...getAppliedMigrationIds(db)]).toEqual(['001_init', '002_idx']);

    const second = runVersionedMigrations(
      db,
      [...migrations, { id: '003_extra', description: 'Extra', up: () => order.push('003') }],
      () => 2000
    );
    expect(second).toEqual({ applied: ['003_extra'], skipped: ['001_init', '002_idx'] });
    expect(order).toEqual(['001', '002', '003']);
  });
});
