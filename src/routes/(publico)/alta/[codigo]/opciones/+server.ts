import { error, json } from '@sveltejs/kit';
import { opcionesAlta } from '$lib/server/passkeys';

export async function POST({ url, cookies, params }) {
	const opciones = await opcionesAlta(url, cookies, params.codigo);
	if (!opciones) error(410, 'Invitación no válida');
	return json(opciones);
}
