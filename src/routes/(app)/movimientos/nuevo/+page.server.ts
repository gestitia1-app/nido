import { fail, redirect } from '@sveltejs/kit';
import { arbolCategorias, cuentaPorDefecto, listarCuentas } from '$lib/server/catalogo';
import { crearMovimiento } from '$lib/server/movimientos';
import { hoy } from '$lib/formato';
import { avisarGastoComun } from '$lib/server/telegram';

export function load({ locals }) {
	const u = locals.usuario!;
	const cuentas = listarCuentas().filter((c) => c.tipo !== 'prestamo');
	return {
		cuentas: cuentas.map((c) => ({ id: c.id, nombre: c.nombre, banco: c.banco, comun: c.titularId === null, mia: c.titularId === u.id })),
		porDefecto: { comun: cuentaPorDefecto('comun', u.id)?.id ?? null, privado: cuentaPorDefecto('privado', u.id)?.id ?? null },
		hoy: hoy(),
		...arbolCategorias()
	};
}

export const actions = {
	default: async ({ request, locals }) => {
		const u = locals.usuario!;
		const f = await request.formData();
		const centimos = Number(f.get('centimos'));
		const ingreso = f.get('ingreso') === '1';
		const cuentaId = Number(f.get('cuentaId'));
		const categoriaId = Number(f.get('categoriaId')) || null;
		const fecha = String(f.get('fecha') ?? '');
		if (!centimos || centimos <= 0) return fail(400, { error: 'Escribe un importe.' });
		if (!cuentaId) return fail(400, { error: 'Primero da de alta una cuenta en Ajustes.' });
		if (!categoriaId) return fail(400, { error: 'Elige una categoría.' });
		if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fail(400, { error: 'La fecha no es válida.' });
		const m = crearMovimiento({
			fecha,
			importe: ingreso ? centimos : -centimos,
			cuentaId,
			categoriaId,
			ambito: f.get('ambito') === 'comun' ? 'comun' : 'privado',
			comercio: String(f.get('comercio') ?? '').trim() || null,
			pagadoPor: u.id,
			origen: 'manual',
			creadoPor: u.id
		});
		void avisarGastoComun(m.id, u.id);
		redirect(303, '/movimientos');
	}
};
