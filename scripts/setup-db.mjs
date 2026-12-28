// Creates the tables and seeds the restaurant. Safe to run repeatedly: it only adds what is missing.
import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env first.');
const sql = neon(process.env.DATABASE_URL);

const statements = [];
for (const file of ['schema.sql', 'seed.sql']) {
  const text = await readFile(new URL(`../db/${file}`, import.meta.url), 'utf8');
  statements.push(...text.replace(/^\s*--.*$/gm, '').split(/;\s*$/m).map((s) => s.trim()).filter(Boolean));
}

await sql.transaction(statements.map((s) => sql.query(s)));
console.log(`Database ready (${statements.length} statements).`);
