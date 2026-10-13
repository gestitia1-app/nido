import { error, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { fijos } from '$lib/server/db/schema';
import { arbolCategorias, listarCuentas } from '$lib/server/catalogo';
import { TIPICOS, actualizarFijo, categoriaPorNombre, guardarNuevoFijo, leerFormularioFijo } from '$lib/server/fijosForm';
import { hoy } from '$lib/formato';

export function load({ params, url }) {
	const comunes = { cuentas: listarCuentas(), ...arbolCategorias() };
	if (params.id === 'nuevo') {
		const t = TIPICOS[url.searchParams.get('tipo') ?? ''];
		return {
			nuevo: true,
			inicial: t
				? { nombre: t.nombre, cadaMeses: t.cada, modoImporte: t.media ? 'media' : 'fijo', categoriaId: categoriaPorNombre(t.categoria), patron: t.patron ?? t.nombre.toLowerCase(), proximo: hoy() }
				: { proximo: hoy() },
			...comunes
		};
	}
	const f = db.select().from(fijos).where(eq(fijos.id, Number(params.id))).get();
	if (!f) error(404, 'Este gasto fijo no existe.');
	return { nuevo: false, inicial: f, ...comunes };
}

export const actions = {
	guardar: async ({ request, params }) => {
		const r = await leerFormularioFijo(request);
		if (r.error) return r.error;
		if (params.id === 'nuevo') guardarNuevoFijo(r.valores);
		else actualizarFijo(Number(params.id), r.valores);
		redirect(303, '/hogar');
	},
	quitar: async ({ params }) => {
		if (params.id !== 'nuevo') actualizarFijo(Number(params.id), { activo: false });
		redirect(303, '/hogar');
	}
};
