import { redirect, type Handle, type ServerInit } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { COOKIE_SESION, validarSesion } from '$lib/server/auth';
import { configurarWebhook } from '$lib/server/telegram';
import { iniciarTareas } from '$lib/server/tareas';

// En local, variables de prueba opcionales en .env.local (no se sube a git)
if (dev) {
	try {
		process.loadEnvFile('.env.local');
	} catch {
		// sin archivo, sin variables extra
	}
}

export const init: ServerInit = async () => {
	if (dev) return;
	iniciarTareas();
	await configurarWebhook();
};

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
