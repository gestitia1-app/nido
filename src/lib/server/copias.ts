import { mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { db } from './db';
import { hoy } from '$lib/formato';

const DIAS_A_GUARDAR = 14;

// Copia consistente de SQLite en la carpeta copias, junto a la base de datos.
// Protege de errores y borrados; la copia fuera del servidor la hace Litestream (Backblaze B2).
export async function copiaLocal() {
	const carpeta = join(dirname(process.env.DATABASE_PATH ?? './data/nido.db'), 'copias');
	mkdirSync(carpeta, { recursive: true });
	await db.$client.backup(join(carpeta, `nido-${hoy()}.db`));
	const limite = Date.now() - DIAS_A_GUARDAR * 864e5;
	for (const f of readdirSync(carpeta)) {
		const ruta = join(carpeta, f);
		if (f.startsWith('nido-') && statSync(ruta).mtimeMs < limite) unlinkSync(ruta);
	}
}
