import { json } from '@sveltejs/kit';
import { arbolCategorias } from '$lib/server/catalogo';
import { usuarioDeClave } from '$lib/server/atajos';
import { texto } from '$lib/server/respuestas';

// Lista para el "Elegir de la lista" del atajo: primero las rápidas, luego el resto de gastos
export function GET({ request, url }) {
	if (!usuarioDeClave(request)) return texto('Clave no válida', 401);
	const { grupos, rapidas } = arbolCategorias();
	const resto = grupos
		.filter((g) => g.clase === 'gasto')
		.flatMap((g) => g.hijas)
		.filter((c) => !rapidas.some((r) => r.id === c.id))
		.map((c) => c.nombre);
	const nombres = [...rapidas.map((c) => c.nombre), ...resto];
	return url.searchParams.get('formato') === 'json' ? json(nombres) : texto(nombres.join('\n'));
}
