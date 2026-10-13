import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as schema from './schema';
import { sembrar } from './semilla';

const ruta = process.env.DATABASE_PATH ?? './data/nido.db';
mkdirSync(dirname(ruta), { recursive: true });

const sqlite = new Database(ruta);
// WAL permite que Litestream copie la base mientras la app escribe
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.pragma('busy_timeout = 5000');

export const db = drizzle(sqlite, { schema });

migrate(db, { migrationsFolder: process.env.MIGRATIONS_PATH ?? './drizzle' });
sembrar(db);
