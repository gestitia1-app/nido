import { redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';

export function load({ locals }) {
	if (locals.usuario) redirect(303, '/');
	return { dev };
}
