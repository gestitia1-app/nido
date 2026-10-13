import { and, eq, isNull, or, sql } from 'drizzle-orm';
import { db } from './db';
import { reglas } from './db/schema';
import type { Ambito } from './catalogo';

// Texto con el que se compara una regla: minúsculas, sin acentos ni espacios repetidos
export const normalizar = (t: string) =>
	t
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

// Devuelve la regla que mejor encaja: primero las de esa persona, luego el patrón más largo.
export function buscarRegla(texto: string, cuentaId: number, importe: number, usuarioId: number | null) {
	const t = normalizar(texto);
	if (!t) return null;
	const abs = Math.abs(importe);
	const candidatas = db
		.select()
		.from(reglas)
		.where(usuarioId === null ? isNull(reglas.usuarioId) : or(isNull(reglas.usuarioId), eq(reglas.usuarioId, usuarioId)))
		.all()
		.filter(
			(r) =>
				t.includes(r.patron) &&
				(r.cuentaId === null || r.cuentaId === cuentaId) &&
				(r.importeMin === null || abs >= r.importeMin) &&
				(r.importeMax === null || abs <= r.importeMax)
		)
		.sort((a, b) => Number(b.usuarioId !== null) - Number(a.usuarioId !== null) || b.patron.length - a.patron.length);
	const r = candidatas[0];
	if (!r) return null;
	db.update(reglas)
		.set({ aciertos: sql`${reglas.aciertos} + 1` })
		.where(eq(reglas.id, r.id))
		.run();
	return r;
}

// "Recordar para la próxima": crea o actualiza la regla de ese comercio
export function recordarRegla(datos: {
	comercio: string;
	categoriaId: number | null;
	ambito: Ambito;
	usuarioId: number | null;
}) {
	const patron = normalizar(datos.comercio);
	if (!patron) return;
	const existente = db
		.select({ id: reglas.id })
		.from(reglas)
		.where(
			and(
				eq(reglas.patron, patron),
				datos.usuarioId === null ? isNull(reglas.usuarioId) : eq(reglas.usuarioId, datos.usuarioId)
			)
		)
		.get();
	const valores = { categoriaId: datos.categoriaId, ambito: datos.ambito, comercio: datos.comercio.trim() };
	if (existente) db.update(reglas).set(valores).where(eq(reglas.id, existente.id)).run();
	else db.insert(reglas).values({ patron, usuarioId: datos.usuarioId, ...valores }).run();
}
