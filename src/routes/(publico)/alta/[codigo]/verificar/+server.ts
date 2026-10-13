import { json } from '@sveltejs/kit';
import { crearSesion } from '$lib/server/auth';
import { verificarAlta } from '$lib/server/passkeys';

export async function POST({ url, cookies, params, request }) {
	try {
		const { respuesta, dispositivo } = await request.json();
		const usuarioId = await verificarAlta(url, cookies, params.codigo, respuesta, String(dispositivo ?? ''));
		if (!usuarioId) return json({ error: 'La invitación ya no es válida. Pide un enlace nuevo.' }, { status: 400 });
		crearSesion(cookies, usuarioId);
		return json({ ok: true });
	} catch {
		return json({ error: 'No se ha podido crear el acceso. Vuelve a intentarlo.' }, { status: 400 });
	}
}
