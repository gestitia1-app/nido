import { and, asc, desc, eq, isNull } from 'drizzle-orm';
import { db } from './db';
import { categorias, cuentas, fijos, movimientos } from './db/schema';
import { normalizar } from './reglas';

// Siguiente fecha de cargo: suma meses y respeta el día (o el último del mes si no existe)
export function siguienteFecha(fecha: string, cadaMeses: number, dia: number) {
	const [a, m] = fecha.split('-').map(Number);
	const total = a * 12 + (m - 1) + cadaMeses;
	const anio = Math.floor(total / 12);
	const mes = (total % 12) + 1;
	const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
	return `${anio}-${String(mes).padStart(2, '0')}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`;
}

const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

export function listarFijos() {
	return db
		.select({
			id: fijos.id,
			nombre: fijos.nombre,
			clase: fijos.clase,
			importe: fijos.importe,
			modoImporte: fijos.modoImporte,
			cadaMeses: fijos.cadaMeses,
			dia: fijos.dia,
			proximo: fijos.proximo,
			ambito: fijos.ambito,
			cuentaId: fijos.cuentaId,
			cuenta: cuentas.nombre,
			categoriaId: fijos.categoriaId,
			categoria: categorias.nombre,
			patron: fijos.patron,
			reservaAnual: fijos.reservaAnual,
			notas: fijos.notas
		})
		.from(fijos)
		.leftJoin(cuentas, eq(fijos.cuentaId, cuentas.id))
		.leftJoin(categorias, eq(fijos.categoriaId, categorias.id))
		.where(eq(fijos.activo, true))
		.orderBy(asc(fijos.proximo))
		.all();
}

export type Fijo = ReturnType<typeof listarFijos>[number];

// Equivalente mensual (en positivo) de un fijo de gasto
export const alMes = (f: { importe: number; cadaMeses: number }) => Math.round(-f.importe / f.cadaMeses);

// Fijos comunes que se cobran en los próximos días
export function proximosCargos(desde: string, dias: number) {
	return listarFijos().filter((f) => f.importe < 0 && diasEntre(desde, f.proximo) <= dias);
}

// Al entrar un movimiento, busca el fijo al que corresponde: mismo texto, importe parecido
// y fecha cercana a la prevista. Si lo encuentra, lo enlaza y avanza el próximo cargo.
export function emparejarFijo(m: {
	id: number;
	fecha: string;
	importe: number;
	cuentaId: number;
	comercio: string | null;
	concepto: string | null;
	comercioOriginal: string | null;
}) {
	const texto = normalizar([m.comercioOriginal, m.comercio, m.concepto].filter(Boolean).join(' '));
	if (!texto) return null;
	const candidato = db
		.select()
		.from(fijos)
		.where(and(eq(fijos.activo, true)))
		.all()
		.find((f) => {
			const patron = normalizar(f.patron || f.nombre);
			if (!patron || !texto.includes(patron)) return false;
			if (f.cuentaId && f.cuentaId !== m.cuentaId) return false;
			if (Math.sign(f.importe) !== Math.sign(m.importe)) return false;
			const margen = f.modoImporte === 'media' ? 0.6 : 0.15;
			if (Math.abs(m.importe - f.importe) > Math.abs(f.importe) * margen) return false;
			return Math.abs(diasEntre(f.proximo, m.fecha)) <= 10;
		});
	if (!candidato) return null;

	db.update(movimientos)
		.set({ fijoId: candidato.id })
		.where(eq(movimientos.id, m.id))
		.run();

	// Importe variable: la media de los últimos tres cargos
	let importe = candidato.importe;
	if (candidato.modoImporte === 'media') {
		const ultimos = db
			.select({ importe: movimientos.importe })
			.from(movimientos)
			.where(and(eq(movimientos.fijoId, candidato.id), isNull(movimientos.borradoEn)))
			.orderBy(desc(movimientos.fecha))
			.limit(3)
			.all();
		if (ultimos.length) importe = Math.round(ultimos.reduce((s, u) => s + u.importe, 0) / ultimos.length);
	}
	db.update(fijos)
		.set({ proximo: siguienteFecha(candidato.proximo, candidato.cadaMeses, candidato.dia), importe })
		.where(eq(fijos.id, candidato.id))
		.run();
	return candidato;
}
