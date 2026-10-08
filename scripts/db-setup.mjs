// Creates the CampusOS tables and loads seed data into Supabase Postgres.
// Usage: add DATABASE_URL to .env.local (Supabase → Connect → "Session pooler" URI), then `npm run db:setup`.
import fs from 'node:fs';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is missing. Add it to .env.local (Supabase dashboard → Connect → Session pooler).');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  for (const file of ['supabase/schema.sql', 'supabase/seed.sql']) {
    process.stdout.write(`Running ${file}… `);
    await client.query(fs.readFileSync(file, 'utf8'));
    console.log('done');
  }
  await client.query("notify pgrst, 'reload schema'");
  const { rows } = await client.query(
    `select (select count(*) from colleges) colleges, (select count(*) from clubs) clubs,
            (select count(*) from issues) issues, (select count(*) from events) events,
            (select count(*) from opportunities) opportunities, (select count(*) from reviews) reviews`
  );
  console.table(rows);
} finally {
  await client.end();
}
