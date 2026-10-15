import { fail } from '@sveltejs/kit';
import { anadirPresupuesto, cambiarTope, cobertura, listarPresupuestos, mesAnterior } from '$lib/server/presupuestos';
import { quitarPresupuesto } from '$lib/server/presupuestos';
import { arbolCategorias } from '$lib/server/catalogo';
import { aCentimos, hoy, mesDe } from '$lib/formato';

export function load() {
	const mes = mesDe(hoy());
	const lista = listarPresupuestos(mes);
	const usadas = new Set(lista.map((p) => p.categoriaId));
	const { grupos } = arbolCategorias();
	return {
		mes,
		anterior: mesAnterior(mes),
		lista,
		cobertura: cobertura(mes),
		disponibles: grupos
			.filter((g) => g.clase === 'gasto')
			.map((g) => ({ ...g, hijas: g.hijas.filter((h) => !usadas.has(h.id)), libre: !usadas.has(g.id) }))
	};
}

const leerTope = (v: FormDataEntryValue | null) => {
	const t = String(v ?? '').trim();
	if (!t) return { tope: null };
	const c = aCentimos(t);
	return c && c > 0 ? { tope: c } : { error: 'El tope tiene que ser un importe mayor que cero, o dejarse vacío.' };
};

export const actions = {
	anadir: async ({ request }) => {
		const f = await request.formData();
		const categoriaId = Number(f.get('categoriaId'));
		if (!categoriaId) return fail(400, { donde: 'anadir', error: 'Elige una categoría.' });
		const t = leerTope(f.get('tope'));
		if (t.error) return fail(400, { donde: 'anadir', error: t.error });
		anadirPresupuesto(categoriaId, t.tope ?? null);
		return { donde: 'anadir', ok: true };
	},
	tope: async ({ request }) => {
		const f = await request.formData();
		const id = Number(f.get('id'));
		const t = leerTope(f.get('tope'));
		if (t.error) return fail(400, { donde: 'tope', id, error: t.error });
		cambiarTope(id, t.tope ?? null);
		return { donde: 'tope', id, ok: true };
	},
	quitar: async ({ request }) => {
		quitarPresupuesto(Number((await request.formData()).get('id')));
		return { donde: 'quitar', ok: true };
	}
};
