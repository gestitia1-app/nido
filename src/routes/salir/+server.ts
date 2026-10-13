import { redirect } from '@sveltejs/kit';
import { cerrarSesion } from '$lib/server/auth';

export function POST({ cookies }) {
	cerrarSesion(cookies);
	redirect(303, '/entrar');
}
