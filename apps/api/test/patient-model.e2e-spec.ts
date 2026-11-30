import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { Client } from 'pg';

const apiRoot = fileURLToPath(new URL('..', import.meta.url));
loadEnv({ path: path.join(apiRoot, '.env') });

describe('Patient model (e2e)', () => {
  let client: Client;

  beforeAll(async () => {
    const databaseUrl = process.env.TEST_DATABASE_URL;

    if (!databaseUrl) {
      throw new Error(
        'TEST_DATABASE_URL is required to run the Patient model e2e test.',
      );
    }

    execSync('npx prisma migrate deploy', {
      cwd: apiRoot,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'inherit',
    });

    client = new Client({ connectionString: databaseUrl });
    await client.connect();
  }, 60_000);

  afterAll(async () => {
    await client?.end();
  });

  it('creates the "Patient" table', async () => {
    const result = await client.query(
      `SELECT table_name
         FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'Patient'`,
    );

    expect(result.rowCount).toBe(1);
  });

  it('adds a "role" column to the "User" table', async () => {
    const result = await client.query(
      `SELECT column_name, column_default, is_nullable, udt_name
         FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'User'
          AND column_name = 'role'`,
    );

    expect(result.rowCount).toBe(1);
    expect(result.rows[0].is_nullable).toBe('NO');
    expect(result.rows[0].udt_name).toBe('Role');
    expect(result.rows[0].column_default).toContain('CUSTOMER');
  });

  it('enforces a unique constraint on ["userId", "cpf"] in "Patient"', async () => {
    const result = await client.query(
      `SELECT i.relname AS index_name
         FROM pg_class t
         JOIN pg_index ix ON ix.indrelid = t.oid
         JOIN pg_class i ON i.oid = ix.indexrelid
        WHERE t.relname = 'Patient'
          AND ix.indisunique = true
          AND (
            SELECT array_agg(a.attname::text ORDER BY k.ord)
            FROM unnest(ix.indkey) WITH ORDINALITY AS k(attnum, ord)
            JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
          ) = ARRAY['userId', 'cpf']::text[]`,
    );

    expect(result.rowCount).toBeGreaterThanOrEqual(1);
  });
});
