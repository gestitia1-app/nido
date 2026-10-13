import { and, eq, isNull, like, lt, sql } from 'drizzle-orm';
import { db } from './db';
import { movimientos } from './db/schema';

// Gasto común revisado de un mes (en positivo, céntimos)
export const gastoComunMes = (mes: string) =>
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
				like(movimientos.fecha, `${mes}-%`)
			)
		)
		.get()?.total ?? 0;
