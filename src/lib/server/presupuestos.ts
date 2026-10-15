import { and, asc, eq, inArray, isNull, like, lt, sql } from 'drizzle-orm';
import { db } from './db';
import { categorias, movimientos, presupuestos } from './db/schema';
import { alMes, listarFijos } from './fijos';
import { datosMes } from './bote';

// Una categoría con hijas (Casa, Ocio) cuenta también lo apuntado en sus subcategorías
function idsDeCategoria(categoriaId: number) {
	const hijas = db.select({ id: categorias.id }).from(categorias).where(eq(categorias.padreId, categoriaId)).all();
	return [categoriaId, ...hijas.map((h) => h.id)];
}

export function gastadoEnCategoria(categoriaId: number, mes: string) {
	return (
		db
			.select({ total: sql<number>`coalesce(sum(-${movimientos.importe}), 0)` })
			.from(movimientos)
			.where(
				and(
					isNull(movimientos.borradoEn),
					eq(movimientos.ambito, 'comun'),
					eq(movimientos.tipo, 'gasto'),
					eq(movimientos.estado, 'revisado'),
					lt(movimientos.importe, 0),
					like(movimientos.fecha, `${mes}-%`),
					inArray(movimientos.categoriaId, idsDeCategoria(categoriaId))
				)
			)
			.get()?.total ?? 0
	);
}

export const mesAnterior = (mes: string) => {
	const [a, m] = mes.split('-').map(Number);
	return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
};

export function listarPresupuestos(mes: string) {
	return db
		.select({ id: presupuestos.id, categoriaId: presupuestos.categoriaId, nombre: categorias.nombre, tope: presupuestos.tope })
		.from(presupuestos)
		.innerJoin(categorias, eq(presupuestos.categoriaId, categorias.id))
		.orderBy(asc(presupuestos.orden), asc(presupuestos.id))
		.all()
		.map((p) => {
			const gastado = gastadoEnCategoria(p.categoriaId, mes);
			return {
				...p,
				gastado,
				anterior: gastadoEnCategoria(p.categoriaId, mesAnterior(mes)),
				fraccion: p.tope ? gastado / p.tope : null
			};
		});
}

export type Presupuesto = ReturnType<typeof listarPresupuestos>[number];

// Presupuestos que vigilan un movimiento de esa categoría (la propia o su categoría padre)
export function presupuestosDeCategoria(categoriaId: number) {
	const padre = db.select({ p: categorias.padreId }).from(categorias).where(eq(categorias.id, categoriaId)).get()?.p;
	const ids = padre ? [categoriaId, padre] : [categoriaId];
	return db.select().from(presupuestos).where(inArray(presupuestos.categoriaId, ids)).all();
}

export function anadirPresupuesto(categoriaId: number, tope: number | null) {
	const orden = (db.select({ n: sql<number>`coalesce(max(${presupuestos.orden}), 0)` }).from(presupuestos).get()?.n ?? 0) + 1;
	db.insert(presupuestos).values({ categoriaId, tope, orden }).onConflictDoUpdate({ target: presupuestos.categoriaId, set: { tope } }).run();
}

export const cambiarTope = (id: number, tope: number | null) =>
	db.update(presupuestos).set({ tope }).where(eq(presupuestos.id, id)).run();

export const quitarPresupuesto = (id: number) => db.delete(presupuestos).where(eq(presupuestos.id, id)).run();

// ¿Llega lo que aportáis? Gastos fijos comunes al mes + topes, frente al presupuesto común
export function cobertura(mes: string) {
	const fijos = listarFijos()
		.filter((f) => f.importe < 0 && f.ambito === 'comun')
		.reduce((s, f) => s + alMes(f), 0);
	const lista = listarPresupuestos(mes);
	const topes = lista.reduce((s, p) => s + (p.tope ?? 0), 0);
	const sinTope = lista.filter((p) => !p.tope).length;
	const aportado = datosMes(mes).presupuestoComun;
	return { fijos, topes, sinTope, aportado, margen: aportado - fijos - topes };
}
