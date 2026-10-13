import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { db } from './db';
import { sesiones, usuarios } from './db/schema';

export const COOKIE_SESION = 'nido_sesion';
const DURACION_SESION = 90 * 24 * 3600 * 1000; // 90 días
const RENOVAR_SI_QUEDAN = 30 * 24 * 3600 * 1000;

export const tokenAleatorio = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha256 = (texto: string) => createHash('sha256').update(texto).digest('hex');

// Dominio y origen que validan las passkeys. En producción salen de ORIGIN; en local, de la petición.
export function relyingParty(url: URL) {
	const origin = process.env.ORIGIN ?? url.origin;
	return { origin, rpID: new URL(origin).hostname, rpName: 'Nido' };
}

export function crearSesion(cookies: Cookies, usuarioId: number) {
	const token = tokenAleatorio();
	const caduca = Date.now() + DURACION_SESION;
	db.insert(sesiones).values({ id: sha256(token), usuarioId, caduca }).run();
	cookies.set(COOKIE_SESION, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		expires: new Date(caduca)
	});
}

export function validarSesion(token: string | undefined) {
	if (!token) return null;
	const id = sha256(token);
	const fila = db
		.select({ caduca: sesiones.caduca, usuarioId: usuarios.id, nombre: usuarios.nombre })
		.from(sesiones)
		.innerJoin(usuarios, eq(sesiones.usuarioId, usuarios.id))
		.where(eq(sesiones.id, id))
		.get();
	if (!fila) return null;
	if (fila.caduca < Date.now()) {
		db.delete(sesiones).where(eq(sesiones.id, id)).run();
		return null;
	}
	if (fila.caduca - Date.now() < RENOVAR_SI_QUEDAN) {
		db.update(sesiones)
			.set({ caduca: Date.now() + DURACION_SESION })
			.where(eq(sesiones.id, id))
			.run();
	}
	return { id: fila.usuarioId, nombre: fila.nombre };
}

export function cerrarSesion(cookies: Cookies) {
	const token = cookies.get(COOKIE_SESION);
	if (token) db.delete(sesiones).where(eq(sesiones.id, sha256(token))).run();
	cookies.delete(COOKIE_SESION, { path: '/' });
}

// Retos de WebAuthn: viven 5 minutos en memoria, ligados a una cookie de un solo uso.
const COOKIE_RETO = 'nido_reto';
const retos = new Map<string, { reto: string; caduca: number }>();

export function guardarReto(cookies: Cookies, reto: string) {
	const ahora = Date.now();
	for (const [k, v] of retos) if (v.caduca < ahora) retos.delete(k);
	const id = tokenAleatorio(16);
	retos.set(id, { reto, caduca: ahora + 5 * 60 * 1000 });
	cookies.set(COOKIE_RETO, id, { path: '/', httpOnly: true, sameSite: 'strict', secure: !dev, maxAge: 300 });
}

export function sacarReto(cookies: Cookies) {
	const id = cookies.get(COOKIE_RETO);
	cookies.delete(COOKIE_RETO, { path: '/' });
	if (!id) return null;
	const r = retos.get(id);
	retos.delete(id);
	if (!r || r.caduca < Date.now()) return null;
	return r.reto;
}
