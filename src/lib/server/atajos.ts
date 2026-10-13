import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from './db';
import { clavesApi, tarjetas, usuarios } from './db/schema';
import { sha256, tokenAleatorio } from './auth';

// Las claves de los atajos se guardan como hash; la clave en claro solo se enseña al crearla.
export function crearClave(usuarioId: number, nombre: string) {
	const clave = `nido_${tokenAleatorio(24)}`;
	db.insert(clavesApi).values({ usuarioId, nombre, hash: sha256(clave) }).run();
	return clave;
}

export function usuarioDeClave(request: Request) {
	const cabecera = request.headers.get('authorization') ?? '';
	const clave = cabecera.replace(/^Bearer\s+/i, '').trim();
	if (!clave.startsWith('nido_')) return null;
	const fila = db
		.select({ claveId: clavesApi.id, id: usuarios.id, nombre: usuarios.nombre })
		.from(clavesApi)
		.innerJoin(usuarios, eq(clavesApi.usuarioId, usuarios.id))
		.where(and(eq(clavesApi.hash, sha256(clave)), isNull(clavesApi.anuladoEn)))
		.get();
	if (!fila) return null;
	db.update(clavesApi).set({ usadoEn: Date.now() }).where(eq(clavesApi.id, fila.claveId)).run();
	return { id: fila.id, nombre: fila.nombre };
}

// Importe tal como lo manda el iPhone: "41,75 €", "€41.75", "1.234,56", 41.75, "-12,30"…
export function leerImporte(valor: unknown): number | null {
	if (typeof valor === 'number') return Number.isFinite(valor) ? Math.round(Math.abs(valor) * 100) : null;
	if (typeof valor !== 'string') return null;
	let t = valor.replace(/[^\d.,]/g, '');
	if (!t) return null;
	const ultimaComa = t.lastIndexOf(',');
	const ultimoPunto = t.lastIndexOf('.');
	if (ultimaComa >= 0 && ultimoPunto >= 0) {
		// El separador que va al final es el decimal
		t = ultimaComa > ultimoPunto ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
	} else if (ultimaComa >= 0 || ultimoPunto >= 0) {
		const sep = ultimaComa >= 0 ? ',' : '.';
		const partes = t.split(sep);
		const decimales = partes.at(-1) ?? '';
		// "1.234" o "1,234" con un solo separador y 3 cifras detrás son miles
		t = partes.length === 2 && decimales.length !== 3 ? partes.join('.') : partes.join('');
	}
	const n = Number(t);
	return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

// Busca la tarjeta por el nombre que da Cartera o por sus últimos 4 dígitos
export function buscarTarjeta(texto: string) {
	const t = texto.trim().toLowerCase();
	if (!t) return null;
	const todas = db.select().from(tarjetas).all();
	return (
		todas.find((c) => c.nombreCartera.trim().toLowerCase() === t) ??
		todas.find((c) => t.includes(c.nombreCartera.trim().toLowerCase())) ??
		todas.find((c) => c.ultimos4 && t.includes(c.ultimos4)) ??
		null
	);
}

// "LIDL" → "Lidl"; los nombres con mayúsculas y minúsculas se dejan como vienen
export function bonito(comercio: string) {
	const c = comercio.trim().replace(/\s+/g, ' ');
	if (c !== c.toUpperCase()) return c;
	return c.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());
}

export const contarClaves = (usuarioId: number) =>
	db
		.select({ n: sql<number>`count(*)` })
		.from(clavesApi)
		.where(and(eq(clavesApi.usuarioId, usuarioId), isNull(clavesApi.anuladoEn)))
		.get()?.n ?? 0;
