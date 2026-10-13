import { error, redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { db } from '$lib/server/db';
import { usuarios } from '$lib/server/db/schema';
import { crearSesion } from '$lib/server/auth';

// Solo existe en desarrollo local: crea una sesión sin passkey para poder probar la app.
export function GET({ cookies }) {
	if (!dev) error(404);
	const u =
		db.select({ id: usuarios.id }).from(usuarios).limit(1).get() ??
		db.insert(usuarios).values({ nombre: 'Prueba' }).returning({ id: usuarios.id }).get();
	crearSesion(cookies, u.id);
	redirect(303, '/');
}
