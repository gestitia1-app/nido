import { and, desc, eq, gt, gte, isNull, like, lte, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from './db';
import { cuentas, meses, movimientos, nominas, usuarios } from './db/schema';
import { listarUsuarios } from './catalogo';
import { guardarAjuste, leerAjuste } from './ajustes';
import { hoy } from '$lib/formato';

// Nómina vigente de una persona en un mes: la última dada de alta hasta ese mes
export function nominaVigente(usuarioId: number, mes: string) {
	return db
		.select()
		.from(nominas)
		.where(and(eq(nominas.usuarioId, usuarioId), lte(nominas.desde, `${mes}-01`)))
		.orderBy(desc(nominas.desde), desc(nominas.id))
		.get();
}

export function guardarNomina(usuarioId: number, neto: number, pagas: number, mes: string) {
	const actual = nominaVigente(usuarioId, mes);
	if (actual && actual.neto === neto && actual.pagas === pagas) return;
	db.insert(nominas).values({ usuarioId, neto, pagas, desde: `${mes}-01` }).run();
}

// Dos formas de repartir: cada uno pone una cantidad fija acordada, o en proporción a su nómina neta mensual
export type ModoReparto = 'fijo' | 'nomina';
export const modoReparto = (): ModoReparto => (leerAjuste('reparto_modo') === 'nomina' ? 'nomina' : 'fijo');
export const cantidadesFijas = (): Record<string, number> => JSON.parse(leerAjuste('reparto_fijo') ?? '{}');
export const guardarModoReparto = (modo: ModoReparto) => guardarAjuste('reparto_modo', modo);

// Con cantidad fija, el presupuesto común del mes en curso es la suma de lo que pone cada uno
export function guardarCantidadesFijas(cantidades: Record<number, number>, mes: string) {
	guardarAjuste('reparto_fijo', JSON.stringify(cantidades));
	guardarAjuste('reparto_modo', 'fijo');
	guardarPresupuesto(mes, Object.values(cantidades).reduce((a, b) => a + b, 0));
}

export type Parte = { id: number; nombre: string; neto: number | null; pagas: number | null; fija: number | null; fraccion: number };

// Parte de cada uno (0 a 1). Un mes cerrado usa el reparto que se congeló al cerrarlo.
export function repartoMes(mes: string): { partes: Parte[]; completo: boolean; congelado: boolean; modo: ModoReparto } {
	const personas = listarUsuarios();
	const modo = modoReparto();
	const fijas = cantidadesFijas();
	const fila = db.select().from(meses).where(eq(meses.mes, mes)).get();
	const congelado = fila?.estado === 'cerrado' && fila.reparto ? (JSON.parse(fila.reparto) as Record<string, number>) : null;

	const partes: Parte[] = personas.map((p) => {
		const n = nominaVigente(p.id, mes);
		return { id: p.id, nombre: p.nombre, neto: n?.neto ?? null, pagas: n?.pagas ?? null, fija: fijas[p.id] ?? null, fraccion: 0 };
	});
	const base = (p: Parte) => (modo === 'fijo' ? (p.fija ?? 0) : (p.neto ?? 0));
	const completo = partes.length > 0 && partes.every((p) => base(p) > 0);
	const total = partes.reduce((s, p) => s + base(p), 0);

	for (const p of partes) {
		if (congelado) p.fraccion = congelado[p.id] ?? 0;
		else if (completo) p.fraccion = base(p) / total;
		else p.fraccion = 1 / partes.length; // mientras falten datos, a partes iguales
	}
	return { partes, completo, congelado: !!congelado, modo };
}

// Reparte un importe según las fracciones; el redondeo se lo queda el último para que la suma cuadre
export function repartir(importe: number, partes: { fraccion: number }[]) {
	const trozos = partes.map((p) => Math.round(importe * p.fraccion));
	if (trozos.length) trozos[trozos.length - 1] += importe - trozos.reduce((a, b) => a + b, 0);
	return trozos;
}

export function datosMes(mes: string) {
	let fila = db.select().from(meses).where(eq(meses.mes, mes)).get();
	if (!fila) {
		// Un mes nuevo hereda el presupuesto común del anterior
		const anterior = db.select().from(meses).where(sql`${meses.mes} < ${mes}`).orderBy(desc(meses.mes)).get();
		fila = db
			.insert(meses)
			.values({ mes, presupuestoComun: anterior?.presupuestoComun ?? 0 })
			.returning()
			.get();
	}
	return fila;
}

export function guardarPresupuesto(mes: string, centimos: number) {
	datosMes(mes);
	db.update(meses).set({ presupuestoComun: centimos }).where(eq(meses.mes, mes)).run();
}

export const cuentaComun = () =>
	db.select().from(cuentas).where(and(isNull(cuentas.titularId), eq(cuentas.archivada, false))).orderBy(cuentas.id).get();

const cuentaPersonal = (usuarioId: number) =>
	db
		.select()
		.from(cuentas)
		.where(and(eq(cuentas.titularId, usuarioId), eq(cuentas.tipo, 'corriente'), eq(cuentas.archivada, false)))
		.orderBy(cuentas.id)
		.get();

// Saldo de una cuenta: el saldo inicial es el que tenía al empezar el día de su fecha.
// Lo apuntado con fecha anterior ya estaba dentro de ese saldo y no lo cambia.
export function saldoCuenta(cuentaId: number) {
	const c = db.select({ inicial: cuentas.saldoInicial, desde: cuentas.fechaSaldoInicial }).from(cuentas).where(eq(cuentas.id, cuentaId)).get();
	const mov =
		db
			.select({ s: sql<number>`coalesce(sum(${movimientos.importe}), 0)` })
			.from(movimientos)
			.where(
				and(
					eq(movimientos.cuentaId, cuentaId),
					isNull(movimientos.borradoEn),
					c?.desde ? gte(movimientos.fecha, c.desde) : undefined
				)
			)
			.get()?.s ?? 0;
	return (c?.inicial ?? 0) + mov;
}

// Aportaciones de un mes: lo que entra en la cuenta común marcado como aportación de cada uno
export function aportacionesMes(mes: string) {
	const comun = cuentaComun();
	const presupuesto = datosMes(mes).presupuestoComun;
	const { partes, completo, congelado, modo } = repartoMes(mes);
	// Con cantidad fija, cada uno aporta exactamente lo acordado
	const esperados = modo === 'fijo' && completo && !congelado ? partes.map((p) => p.fija ?? 0) : repartir(presupuesto, partes);
	return partes.map((p, i) => {
		const hecho = comun
			? (db
					.select({ s: sql<number>`coalesce(sum(${movimientos.importe}), 0)` })
					.from(movimientos)
					.where(
						and(
							eq(movimientos.cuentaId, comun.id),
							eq(movimientos.tipo, 'aportacion'),
							eq(movimientos.pagadoPor, p.id),
							gt(movimientos.importe, 0),
							isNull(movimientos.borradoEn),
							like(movimientos.fecha, `${mes}-%`)
						)
					)
					.get()?.s ?? 0)
			: 0;
		return { ...p, esperado: esperados[i], hecho };
	});
}

// Adelantos: gastos comunes pagados con una cuenta personal. Lo que el bote debe a cada uno es
// la suma de sus adelantos menos lo que ya se le ha devuelto (liquidaciones).
export function deudaDelBote(usuarioId: number) {
	const base = and(isNull(movimientos.borradoEn), eq(cuentas.titularId, usuarioId));
	const adelantos =
		db
			.select({ s: sql<number>`coalesce(sum(-${movimientos.importe}), 0)` })
			.from(movimientos)
			.innerJoin(cuentas, eq(movimientos.cuentaId, cuentas.id))
			.where(and(base, eq(movimientos.ambito, 'comun'), eq(movimientos.tipo, 'gasto'), eq(movimientos.estado, 'revisado')))
			.get()?.s ?? 0;
	const devuelto =
		db
			.select({ s: sql<number>`coalesce(sum(${movimientos.importe}), 0)` })
			.from(movimientos)
			.innerJoin(cuentas, eq(movimientos.cuentaId, cuentas.id))
			.where(and(base, eq(movimientos.tipo, 'liquidacion')))
			.get()?.s ?? 0;
	return adelantos - devuelto;
}

export function adelantosMes(usuarioId: number, mes: string) {
	return db
		.select({ id: movimientos.id, fecha: movimientos.fecha, importe: movimientos.importe, comercio: movimientos.comercio, cuenta: cuentas.nombre })
		.from(movimientos)
		.innerJoin(cuentas, eq(movimientos.cuentaId, cuentas.id))
		.where(
			and(
				isNull(movimientos.borradoEn),
				eq(cuentas.titularId, usuarioId),
				eq(movimientos.ambito, 'comun'),
				eq(movimientos.tipo, 'gasto'),
				eq(movimientos.estado, 'revisado'),
				like(movimientos.fecha, `${mes}-%`)
			)
		)
		.orderBy(desc(movimientos.fecha))
		.all();
}

// Un traspaso son dos movimientos enlazados: sale de una cuenta y entra en la otra
function traspaso(datos: {
	fecha?: string;
	tipo: 'aportacion' | 'liquidacion';
	desde: number | null;
	hacia: number | null;
	importe: number;
	pagadoPor: number;
	creadoPor: number;
	concepto: string;
}) {
	const grupo = randomUUID();
	const comunes = { fecha: datos.fecha ?? hoy(), tipo: datos.tipo, estado: 'revisado' as const, origen: 'manual' as const, grupoTraspaso: grupo, pagadoPor: datos.pagadoPor, creadoPor: datos.creadoPor, comercio: datos.concepto };
	db.transaction((tx) => {
		if (datos.desde) tx.insert(movimientos).values({ ...comunes, cuentaId: datos.desde, importe: -datos.importe, ambito: datos.tipo === 'aportacion' ? 'privado' : 'comun' }).run();
		if (datos.hacia) tx.insert(movimientos).values({ ...comunes, cuentaId: datos.hacia, importe: datos.importe, ambito: datos.tipo === 'aportacion' ? 'comun' : 'privado' }).run();
	});
}

export function registrarAportacion(usuarioId: number, importe: number, creadoPor: number, fecha?: string) {
	const comun = cuentaComun();
	if (!comun) throw new Error('No hay cuenta común');
	const u = db.select({ nombre: usuarios.nombre }).from(usuarios).where(eq(usuarios.id, usuarioId)).get();
	traspaso({ fecha, tipo: 'aportacion', desde: cuentaPersonal(usuarioId)?.id ?? null, hacia: comun.id, importe, pagadoPor: usuarioId, creadoPor, concepto: `Aportación de ${u?.nombre ?? ''}`.trim() });
}

export function saldarAdelantos(usuarioId: number, creadoPor: number) {
	const deuda = deudaDelBote(usuarioId);
	const comun = cuentaComun();
	const personal = cuentaPersonal(usuarioId);
	if (deuda <= 0 || !comun || !personal) return false;
	traspaso({ tipo: 'liquidacion', desde: comun.id, hacia: personal.id, importe: deuda, pagadoPor: usuarioId, creadoPor, concepto: 'Devolución de adelantos' });
	return true;
}
