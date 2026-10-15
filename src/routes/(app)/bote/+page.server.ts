import { fail } from '@sveltejs/kit';
import {
	adelantosMes,
	aportacionesMes,
	cuentaComun,
	datosMes,
	deudaDelBote,
	guardarCantidadesFijas,
	guardarModoReparto,
	guardarNomina,
	guardarPresupuesto,
	registrarAportacion,
	repartoMes,
	saldarAdelantos,
	saldoCuenta
} from '$lib/server/bote';
import { aCentimos, hoy, mesDe } from '$lib/formato';

export function load({ locals }) {
	const mes = mesDe(hoy());
	const comun = cuentaComun();
	const reparto = repartoMes(mes);
	return {
		mes,
		hoy: hoy(),
		yo: locals.usuario!.id,
		comun: comun ? { nombre: comun.nombre, banco: comun.banco, saldo: saldoCuenta(comun.id) } : null,
		presupuesto: datosMes(mes).presupuestoComun,
		reparto,
		aportaciones: aportacionesMes(mes),
		adelantos: reparto.partes.map((p) => ({ id: p.id, nombre: p.nombre, deuda: deudaDelBote(p.id), lista: adelantosMes(p.id, mes) }))
	};
}

export const actions = {
	modo: async ({ request }) => {
		guardarModoReparto((await request.formData()).get('modo') === 'nomina' ? 'nomina' : 'fijo');
		return { donde: 'modo', ok: true };
	},
	fijas: async ({ request }) => {
		const f = await request.formData();
		const cantidades: Record<number, number> = {};
		for (const id of f.getAll('usuarioId').map(Number)) {
			const c = aCentimos(String(f.get(`fija-${id}`) ?? ''));
			if (!c || c <= 0) return fail(400, { donde: 'fijas', error: 'Pon lo que aporta cada uno al mes.' });
			cantidades[id] = c;
		}
		guardarCantidadesFijas(cantidades, mesDe(hoy()));
		return { donde: 'fijas', ok: true };
	},
	nominas: async ({ request }) => {
		const f = await request.formData();
		const mes = mesDe(hoy());
		const ids = f.getAll('usuarioId').map(Number);
		for (const id of ids) {
			const neto = aCentimos(String(f.get(`neto-${id}`) ?? ''));
			const pagas = Number(f.get(`pagas-${id}`));
			if (!neto || neto <= 0) return fail(400, { donde: 'nominas', error: 'Pon el neto mensual de cada uno.' });
			if (pagas !== 12 && pagas !== 14) return fail(400, { donde: 'nominas', error: 'Las pagas son 12 o 14.' });
			guardarNomina(id, neto, pagas, mes);
		}
		return { donde: 'nominas', ok: true };
	},
	presupuesto: async ({ request }) => {
		const c = aCentimos(String((await request.formData()).get('presupuesto') ?? ''));
		if (c === null || c < 0) return fail(400, { donde: 'presupuesto', error: 'Escribe un importe.' });
		guardarPresupuesto(mesDe(hoy()), c);
		return { donde: 'presupuesto', ok: true };
	},
	aportacion: async ({ request, locals }) => {
		const f = await request.formData();
		const importe = aCentimos(String(f.get('importe') ?? ''));
		if (!importe || importe <= 0) return fail(400, { donde: 'aportacion', error: 'Escribe el importe de la aportación.' });
		if (!cuentaComun()) return fail(400, { donde: 'aportacion', error: 'Primero da de alta la cuenta común en Ajustes.' });
		const fecha = String(f.get('fecha') ?? '');
		if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fail(400, { donde: 'aportacion', error: 'Pon la fecha de la aportación.' });
		registrarAportacion(Number(f.get('usuarioId')), importe, locals.usuario!.id, fecha);
		return { donde: 'aportacion', ok: true };
	},
	saldar: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('usuarioId'));
		if (!saldarAdelantos(id, locals.usuario!.id))
			return fail(400, { donde: 'saldar', error: 'No hay nada que saldar, o falta la cuenta personal en Ajustes.' });
		return { donde: 'saldar', ok: true };
	}
};
