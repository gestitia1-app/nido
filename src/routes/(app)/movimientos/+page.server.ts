import { fail } from '@sveltejs/kit';
import { arbolCategorias } from '$lib/server/catalogo';
import { listarMes, listarPendientes, revisar } from '$lib/server/movimientos';
import { hoy, mesDe } from '$lib/formato';
import { avisarGastoComun } from '$lib/server/telegram';

export function load({ locals, url }) {
	const usuario = locals.usuario!;
	const mes = /^\d{4}-\d{2}$/.test(url.searchParams.get('mes') ?? '') ? url.searchParams.get('mes')! : mesDe(hoy());
	return {
		mes,
		pendientes: listarPendientes(usuario.id),
		movimientos: listarMes(usuario.id, mes),
		...arbolCategorias()
	};
}

export const actions = {
	revisar: async ({ request, locals }) => {
		const f = await request.formData();
		const id = Number(f.get('id'));
		const ambito = f.get('ambito') === 'comun' ? 'comun' : 'privado';
		const categoriaId = Number(f.get('categoriaId')) || null;
		if (!categoriaId) return fail(400, { id, error: 'Elige una categoría.' });
		const ok = revisar(id, locals.usuario!.id, { ambito, categoriaId, recordar: f.get('recordar') === 'on' });
		if (!ok) return fail(404, { id, error: 'Este movimiento ya no existe.' });
		void avisarGastoComun(id, locals.usuario!.id);
		return { revisado: id };
	}
};
