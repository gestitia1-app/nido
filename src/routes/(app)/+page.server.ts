import { eq, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { cuentas } from '$lib/server/db/schema';
import { gastoComunMes } from '$lib/server/resumen';
import { listarPendientes } from '$lib/server/movimientos';
import { hoy, mesDe } from '$lib/formato';

export function load({ locals }) {
	const u = locals.usuario!;
	const mes = mesDe(hoy());
	const gastoComun = gastoComunMes(mes);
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
