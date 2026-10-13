import { json } from '@sveltejs/kit';
import { crearSesion } from '$lib/server/auth';
import { verificarEntrada } from '$lib/server/passkeys';

export async function POST({ url, cookies, request }) {
	try {
		const usuarioId = await verificarEntrada(url, cookies, await request.json());
		if (!usuarioId) return json({ error: 'Este dispositivo no está dado de alta en Nido.' }, { status: 400 });
		crearSesion(cookies, usuarioId);
		return json({ ok: true });
	} catch {
		return json({ error: 'No se ha podido comprobar tu acceso. Vuelve a intentarlo.' }, { status: 400 });
	}
}
