import { error, fail, redirect } from '@sveltejs/kit';
import { arbolCategorias, listarCuentas } from '$lib/server/catalogo';
import { actualizar, borrar, marcarRevisado, obtener } from '$lib/server/movimientos';
import { aCentimos } from '$lib/formato';

export function load({ params, locals }) {
	const m = obtener(Number(params.id), locals.usuario!.id);
	if (!m) error(404, 'Este movimiento no existe o no puedes verlo.');
	return { m, cuentas: listarCuentas(), ...arbolCategorias() };
}

export const actions = {
	guardar: async ({ request, params, locals }) => {
		const f = await request.formData();
		const valor = aCentimos(String(f.get('importe') ?? ''));
		const signo = f.get('ingreso') === '1' ? 1 : -1;
		const fecha = String(f.get('fecha') ?? '');
		if (!valor || valor <= 0) return fail(400, { error: 'Escribe un importe válido.' });
		if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fail(400, { error: 'La fecha no es válida.' });
		const ok = actualizar(Number(params.id), locals.usuario!.id, {
			importe: signo * valor,
			fecha,
			comercio: String(f.get('comercio') ?? '').trim() || null,
			categoriaId: Number(f.get('categoriaId')) || null,
			ambito: f.get('ambito') === 'comun' ? 'comun' : 'privado',
			cuentaId: Number(f.get('cuentaId')),
			notas: String(f.get('notas') ?? '').trim() || null
		});
		if (!ok) return fail(404, { error: 'Este movimiento ya no existe.' });
		// Guardar con categoría cuenta como revisarlo
		if (Number(f.get('categoriaId'))) marcarRevisado(Number(params.id));
		redirect(303, '/movimientos');
	},
	borrar: async ({ params, locals }) => {
		borrar(Number(params.id), locals.usuario!.id);
		redirect(303, '/movimientos');
	}
};
