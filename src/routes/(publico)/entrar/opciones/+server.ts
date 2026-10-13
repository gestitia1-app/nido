import { json } from '@sveltejs/kit';
import { opcionesEntrada } from '$lib/server/passkeys';

export async function POST({ url, cookies }) {
	return json(await opcionesEntrada(url, cookies));
}
