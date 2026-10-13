import { usuarioDeClave } from '$lib/server/atajos';
import { listarPendientes } from '$lib/server/movimientos';
import { gastoComunMes } from '$lib/server/resumen';
import { texto } from '$lib/server/respuestas';
import { euros, hoy, mesDe, nombreMes } from '$lib/formato';

// Atajo "¿Cómo vamos?": una frase que Siri puede leer
export function GET({ request }) {
	const u = usuarioDeClave(request);
	if (!u) return texto('Clave no válida', 401);
	const mes = mesDe(hoy());
	const n = listarPendientes(u.id).length;
	const pend = n === 0 ? 'No hay nada por revisar.' : n === 1 ? 'Hay 1 movimiento por revisar.' : `Hay ${n} movimientos por revisar.`;
	const nombre = nombreMes(mes);
	return texto(`${nombre[0].toUpperCase()}${nombre.slice(1)}: ${euros(gastoComunMes(mes))} de gasto común. ${pend}`);
}
