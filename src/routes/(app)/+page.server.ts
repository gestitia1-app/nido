import { and, eq, isNull, like, lt, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { cuentas, movimientos } from '$lib/server/db/schema';
import { listarPendientes } from '$lib/server/movimientos';
import { hoy, mesDe } from '$lib/formato';

export function load({ locals }) {
	const u = locals.usuario!;
	const mes = mesDe(hoy());
	const gastoComun =
		db
			.select({ total: sql<number>`coalesce(sum(-${movimientos.importe}), 0)` })
			.from(movimientos)
			.where(
				and(
					isNull(movimientos.borradoEn),
					eq(movimientos.ambito, 'comun'),
					eq(movimientos.estado, 'revisado'),
					lt(movimientos.importe, 0),
					like(movimientos.fecha, `${mes}-%`)
				)
			)
			.get()?.total ?? 0;
	const nCuentas = db.select({ n: sql<number>`count(*)` }).from(cuentas).where(eq(cuentas.archivada, false)).get()?.n ?? 0;
	const pendientes = listarPendientes(u.id);
	return {
		nombre: u.nombre,
		mes,
		gastoComun,
		nCuentas,
		pendientes: pendientes.length,
		pendientesNombres: [...new Set(pendientes.map((p) => p.comercio).filter(Boolean))].slice(0, 3)
	};
}
