import { and, desc, eq, isNull, like, or, sql } from 'drizzle-orm';
import { db } from './db';
import { categorias, cuentas, movimientos, registro, tarjetas, usuarios } from './db/schema';
import { buscarRegla, recordarRegla } from './reglas';
import { emparejarFijo } from './fijos';
import type { Ambito } from './catalogo';

type Origen = (typeof movimientos.$inferInsert)['origen'];

export type NuevoMovimiento = {
	fecha: string;
	hora?: string | null;
	importe: number; // céntimos, negativo = gasto
	cuentaId: number;
	tarjetaId?: number | null;
	comercioOriginal?: string | null;
	comercio?: string | null;
	concepto?: string | null;
	categoriaId?: number | null;
	ambito?: Ambito | null;
	pagadoPor: number;
	origen: Origen;
	notas?: string | null;
	creadoPor: number;
};

// Lo que una persona puede ver: todo lo común y lo privado suyo
const visiblePara = (usuarioId: number) =>
	and(isNull(movimientos.borradoEn), or(eq(movimientos.ambito, 'comun'), eq(movimientos.pagadoPor, usuarioId)));

export function crearMovimiento(m: NuevoMovimiento) {
	const cuenta = db.select().from(cuentas).where(eq(cuentas.id, m.cuentaId)).get();
	if (!cuenta) throw new Error('La cuenta no existe');

	let { categoriaId = null, ambito = null, comercio = null } = m;
	let porRegla = false;
	const texto = m.comercioOriginal ?? m.comercio ?? m.concepto ?? '';
	if ((categoriaId === null || ambito === null) && texto) {
		const r = buscarRegla(texto, m.cuentaId, m.importe, m.pagadoPor);
		if (r) {
			categoriaId ??= r.categoriaId;
			ambito ??= r.ambito;
			comercio ??= r.comercio;
			porRegla = true;
		}
	}
	// Lo pagado desde la cuenta común siempre es común
	if (cuenta.titularId === null) ambito = 'comun';
	const completo = categoriaId !== null && ambito !== null;
	// Lo que entra solo (Apple Pay, extracto) sin regla se queda pendiente de revisar
	const automatico = m.origen === 'applepay' || m.origen === 'extracto' || m.origen === 'fijo';
	const estado = completo && (!automatico || porRegla) ? 'revisado' : 'pendiente';

	const fila = db
		.insert(movimientos)
		.values({
			fecha: m.fecha,
			hora: m.hora ?? null,
			importe: m.importe,
			tipo: m.importe > 0 ? 'ingreso' : 'gasto',
			cuentaId: m.cuentaId,
			tarjetaId: m.tarjetaId ?? null,
			comercioOriginal: m.comercioOriginal ?? null,
			comercio: comercio ?? m.comercioOriginal ?? null,
			concepto: m.concepto ?? null,
			categoriaId,
			ambito: ambito ?? 'privado',
			pagadoPor: m.pagadoPor,
			estado,
			origen: m.origen,
			notas: m.notas ?? null,
			creadoPor: m.creadoPor
		})
		.returning()
		.get();

	// Si es el cargo de un gasto fijo, toma su categoría y ámbito y queda revisado
	const fijo = emparejarFijo(fila);
	if (!fijo) return fila;
	const cambios = {
		fijoId: fijo.id,
		categoriaId: fila.categoriaId ?? fijo.categoriaId,
		ambito: cuenta.titularId === null ? ('comun' as const) : fila.categoriaId ? fila.ambito : fijo.ambito,
		estado: 'revisado' as const
	};
	db.update(movimientos).set(cambios).where(eq(movimientos.id, fila.id)).run();
	return { ...fila, ...cambios };
}

const columnas = {
	id: movimientos.id,
	fecha: movimientos.fecha,
	hora: movimientos.hora,
	importe: movimientos.importe,
	tipo: movimientos.tipo,
	comercio: movimientos.comercio,
	concepto: movimientos.concepto,
	ambito: movimientos.ambito,
	estado: movimientos.estado,
	origen: movimientos.origen,
	notas: movimientos.notas,
	categoriaId: movimientos.categoriaId,
	categoria: categorias.nombre,
	cuentaId: movimientos.cuentaId,
	cuenta: cuentas.nombre,
	cuentaComun: sql<boolean>`${cuentas.titularId} is null`,
	tarjeta: tarjetas.nombreCartera,
	pagadoPor: movimientos.pagadoPor,
	pagador: usuarios.nombre
};

const consulta = () =>
	db
		.select(columnas)
		.from(movimientos)
		.innerJoin(cuentas, eq(movimientos.cuentaId, cuentas.id))
		.leftJoin(categorias, eq(movimientos.categoriaId, categorias.id))
		.leftJoin(tarjetas, eq(movimientos.tarjetaId, tarjetas.id))
		.leftJoin(usuarios, eq(movimientos.pagadoPor, usuarios.id));

export type FilaMovimiento = ReturnType<typeof listarMes>[number];

export const listarMes = (usuarioId: number, mes: string) =>
	consulta()
		.where(and(visiblePara(usuarioId), eq(movimientos.estado, 'revisado'), like(movimientos.fecha, `${mes}-%`)))
		.orderBy(desc(movimientos.fecha), desc(movimientos.id))
		.all();

export const listarPendientes = (usuarioId: number) =>
	consulta()
		.where(and(visiblePara(usuarioId), eq(movimientos.estado, 'pendiente')))
		.orderBy(desc(movimientos.fecha), desc(movimientos.id))
		.all();

export const obtener = (id: number, usuarioId: number) =>
	consulta()
		.where(and(eq(movimientos.id, id), visiblePara(usuarioId)))
		.get();

export function revisar(
	id: number,
	usuarioId: number,
	datos: { ambito: Ambito; categoriaId: number | null; recordar: boolean }
) {
	const m = obtener(id, usuarioId);
	if (!m) return false;
	const ambito = m.cuentaComun ? 'comun' : datos.ambito;
	db.update(movimientos)
		.set({ ambito, categoriaId: datos.categoriaId, estado: 'revisado', actualizadoEn: Date.now() })
		.where(eq(movimientos.id, id))
		.run();
	if (datos.recordar && m.comercio) {
		recordarRegla({ comercio: m.comercio, categoriaId: datos.categoriaId, ambito, usuarioId: m.pagadoPor });
	}
	return true;
}

export function actualizar(
	id: number,
	usuarioId: number,
	datos: Partial<Pick<NuevoMovimiento, 'fecha' | 'importe' | 'cuentaId' | 'comercio' | 'categoriaId' | 'ambito' | 'notas'>>
) {
	const m = obtener(id, usuarioId);
	if (!m) return false;
	const cambios = { ...datos, actualizadoEn: Date.now() } as Partial<typeof movimientos.$inferInsert>;
	if (datos.importe !== undefined && m.tipo !== 'aportacion' && m.tipo !== 'liquidacion') {
		cambios.tipo = datos.importe > 0 ? 'ingreso' : 'gasto';
	}
	db.transaction((tx) => {
		tx.update(movimientos).set(cambios).where(eq(movimientos.id, id)).run();
		// Un traspaso tiene dos lados: la fecha y el importe cambian en los dos
		const grupo = tx.select({ g: movimientos.grupoTraspaso }).from(movimientos).where(eq(movimientos.id, id)).get()?.g;
		if (grupo && (datos.fecha !== undefined || datos.importe !== undefined)) {
			const otros = tx.select().from(movimientos).where(and(eq(movimientos.grupoTraspaso, grupo), sql`${movimientos.id} != ${id}`)).all();
			for (const o of otros) {
				const ajuste: Partial<typeof movimientos.$inferInsert> = { actualizadoEn: Date.now() };
				if (datos.fecha !== undefined) ajuste.fecha = datos.fecha;
				if (datos.importe !== undefined) ajuste.importe = Math.sign(o.importe) * Math.abs(datos.importe);
				tx.update(movimientos).set(ajuste).where(eq(movimientos.id, o.id)).run();
			}
		}
		tx.insert(registro)
			.values({ usuarioId, accion: 'editar', entidad: 'movimiento', entidadId: String(id), datos: JSON.stringify(datos) })
			.run();
	});
	return true;
}

export const marcarRevisado = (id: number) =>
	db.update(movimientos).set({ estado: 'revisado' }).where(eq(movimientos.id, id)).run();

export function borrar(id: number, usuarioId: number) {
	const m = obtener(id, usuarioId);
	if (!m) return false;
	const grupo = db.select({ g: movimientos.grupoTraspaso }).from(movimientos).where(eq(movimientos.id, id)).get()?.g;
	db.update(movimientos)
		.set({ borradoEn: Date.now() })
		.where(grupo ? eq(movimientos.grupoTraspaso, grupo) : eq(movimientos.id, id))
		.run();
	db.insert(registro)
		.values({ usuarioId, accion: 'borrar', entidad: 'movimiento', entidadId: String(id), datos: JSON.stringify(m) })
		.run();
	return true;
}
