import { sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { categorias, usuarios } from '$lib/server/db/schema';

export function load() {
	const nCategorias = db.select({ n: sql<number>`count(*)` }).from(categorias).get()?.n ?? 0;
	const nUsuarios = db.select({ n: sql<number>`count(*)` }).from(usuarios).get()?.n ?? 0;
	return { nCategorias, nUsuarios };
}
