import { redirect, type Handle } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { COOKIE_SESION, validarSesion } from '$lib/server/auth';

const esPublica = (p: string) =>
	p === '/entrar' ||
	p.startsWith('/entrar/') ||
	p.startsWith('/alta/') ||
	p.startsWith('/api/atajos/') ||
	p.startsWith('/api/telegram') ||
	(dev && p.startsWith('/dev/'));

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.usuario = validarSesion(event.cookies.get(COOKIE_SESION));
	const ruta = event.url.pathname;

	if (!event.locals.usuario && !esPublica(ruta)) {
		if (ruta.startsWith('/api/')) return new Response('No autorizado', { status: 401 });
		redirect(303, '/entrar');
	}

	const respuesta = await resolve(event);
	respuesta.headers.set('X-Frame-Options', 'DENY');
	respuesta.headers.set('X-Content-Type-Options', 'nosniff');
	respuesta.headers.set('Referrer-Policy', 'same-origin');
	return respuesta;
};
