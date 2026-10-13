import { asc, eq } from 'drizzle-orm';
import { db } from './db';
import { categorias, cuentas, tarjetas, usuarios } from './db/schema';

export type Ambito = 'comun' | 'privado';

export const listarUsuarios = () =>
	db.select({ id: usuarios.id, nombre: usuarios.nombre }).from(usuarios).orderBy(asc(usuarios.id)).all();

export const listarCuentas = () =>
	db.select().from(cuentas).where(eq(cuentas.archivada, false)).orderBy(asc(cuentas.id)).all();

export const listarTarjetas = () =>
	db
		.select({
			id: tarjetas.id,
			nombreCartera: tarjetas.nombreCartera,
			ultimos4: tarjetas.ultimos4,
			cuentaId: tarjetas.cuentaId,
			cuenta: cuentas.nombre,
			usuarioId: tarjetas.usuarioId
		})
		.from(tarjetas)
		.innerJoin(cuentas, eq(tarjetas.cuentaId, cuentas.id))
		.orderBy(asc(tarjetas.id))
		.all();

export type Categoria = { id: number; nombre: string; clase: 'gasto' | 'ingreso'; ambito: Ambito | null; rapida: boolean };
export type Grupo = Categoria & { hijas: Categoria[] };

export function arbolCategorias() {
	const todas = db
		.select()
		.from(categorias)
		.where(eq(categorias.archivada, false))
		.orderBy(asc(categorias.orden))
		.all();
	const aCat = (c: (typeof todas)[number]): Categoria => ({
		id: c.id,
		nombre: c.nombre,
		clase: c.clase,
		ambito: c.ambitoPorDefecto,
		rapida: c.rapida
	});
	const grupos: Grupo[] = todas
		.filter((c) => c.padreId === null)
		.map((p) => ({ ...aCat(p), hijas: todas.filter((h) => h.padreId === p.id).map(aCat) }));
	const rapidas = todas.filter((c) => c.rapida && c.clase === 'gasto').map(aCat);
	return { grupos, rapidas };
}

// Cuenta por defecto para un gasto: la común si es común; la primera del pagador si es privado.
export function cuentaPorDefecto(ambito: Ambito, usuarioId: number) {
	const todas = listarCuentas().filter((c) => c.tipo !== 'prestamo' && c.tipo !== 'inversion');
	if (ambito === 'comun') return todas.find((c) => c.titularId === null) ?? todas[0];
	return todas.find((c) => c.titularId === usuarioId) ?? todas[0];
}
