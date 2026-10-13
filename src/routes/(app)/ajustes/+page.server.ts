import { fail } from '@sveltejs/kit';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { clavesApi, cuentas, tarjetas } from '$lib/server/db/schema';
import { crearClave } from '$lib/server/atajos';
import { chatGrupo, crearCodigoVinculo, desvincular, telegramActivo, usuarioBot } from '$lib/server/telegram';
import { usuarios } from '$lib/server/db/schema';
import { listarCuentas, listarTarjetas, listarUsuarios } from '$lib/server/catalogo';
import { aCentimos, hoy } from '$lib/formato';

export async function load({ locals }) {
	const claves = db
		.select({ id: clavesApi.id, nombre: clavesApi.nombre, usadoEn: clavesApi.usadoEn })
		.from(clavesApi)
		.where(and(eq(clavesApi.usuarioId, locals.usuario!.id), isNull(clavesApi.anuladoEn)))
		.orderBy(desc(clavesApi.id))
		.all();
	const miChat = db.select({ c: usuarios.telegramChatId }).from(usuarios).where(eq(usuarios.id, locals.usuario!.id)).get()?.c;
	const telegram = telegramActivo()
		? { activo: true, bot: await usuarioBot(), conectado: !!miChat, grupo: !!chatGrupo() }
		: { activo: false, bot: null, conectado: false, grupo: false };
	return { cuentas: listarCuentas(), tarjetas: listarTarjetas(), usuarios: listarUsuarios(), claves, telegram };
}

const TIPOS = ['corriente', 'ahorro', 'inversion', 'efectivo', 'prestamo'] as const;
const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export const actions = {
	cuenta: async ({ request }) => {
		const f = await request.formData();
		const nombre = texto(f, 'nombre');
		const banco = texto(f, 'banco');
		const tipo = texto(f, 'tipo') as (typeof TIPOS)[number];
		const titular = texto(f, 'titular');
		if (!nombre || !banco) return fail(400, { donde: 'cuenta', error: 'Pon el nombre y el banco.' });
		if (!TIPOS.includes(tipo)) return fail(400, { donde: 'cuenta', error: 'Elige el tipo de cuenta.' });
		db.insert(cuentas)
			.values({
				nombre,
				banco,
				tipo,
				titularId: titular === 'comun' ? null : Number(titular),
				saldoInicial: aCentimos(texto(f, 'saldo')) ?? 0,
				fechaSaldoInicial: hoy()
			})
			.run();
		return { donde: 'cuenta', ok: true };
	},
	archivarCuenta: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		db.update(cuentas).set({ archivada: true }).where(eq(cuentas.id, id)).run();
	},
	tarjeta: async ({ request }) => {
		const f = await request.formData();
		const nombreCartera = texto(f, 'nombreCartera');
		const cuentaId = Number(texto(f, 'cuentaId'));
		const ultimos4 = texto(f, 'ultimos4').replace(/\D/g, '').slice(-4) || null;
		if (!nombreCartera || !cuentaId) return fail(400, { donde: 'tarjeta', error: 'Pon el nombre de la tarjeta y su cuenta.' });
		db.insert(tarjetas)
			.values({ nombreCartera, cuentaId, ultimos4, usuarioId: Number(texto(f, 'usuarioId')) || null })
			.run();
		return { donde: 'tarjeta', ok: true };
	},
	clave: async ({ request, locals }) => {
		const nombre = texto(await request.formData(), 'nombre');
		if (!nombre) return fail(400, { donde: 'clave', error: 'Ponle un nombre, por ejemplo «iPhone de Dani».' });
		return { donde: 'clave', clave: crearClave(locals.usuario!.id, nombre), nombre };
	},
	anularClave: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		db.update(clavesApi)
			.set({ anuladoEn: Date.now() })
			.where(and(eq(clavesApi.id, id), eq(clavesApi.usuarioId, locals.usuario!.id)))
			.run();
	},
	telegramYo: async ({ locals }) => {
		const bot = await usuarioBot();
		if (!bot) return fail(400, { donde: 'telegram', error: 'El bot de Telegram no está configurado todavía.' });
		return { donde: 'telegram', enlace: `https://t.me/${bot}?start=${crearCodigoVinculo('usuario', locals.usuario!.id)}` };
	},
	telegramGrupo: async ({ locals }) => {
		if (!telegramActivo()) return fail(400, { donde: 'telegram', error: 'El bot de Telegram no está configurado todavía.' });
		return { donde: 'telegram', codigoGrupo: crearCodigoVinculo('grupo', locals.usuario!.id) };
	},
	telegramSalir: async ({ locals }) => {
		desvincular(locals.usuario!.id);
		return { donde: 'telegram', ok: true };
	},
	borrarTarjeta: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		db.delete(tarjetas).where(eq(tarjetas.id, id)).run();
	}
};
