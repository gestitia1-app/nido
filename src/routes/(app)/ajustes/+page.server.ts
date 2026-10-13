import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { cuentas, tarjetas } from '$lib/server/db/schema';
import { listarCuentas, listarTarjetas, listarUsuarios } from '$lib/server/catalogo';
import { aCentimos } from '$lib/formato';

export function load() {
	return { cuentas: listarCuentas(), tarjetas: listarTarjetas(), usuarios: listarUsuarios() };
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
				saldoInicial: aCentimos(texto(f, 'saldo')) ?? 0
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
	borrarTarjeta: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		db.delete(tarjetas).where(eq(tarjetas.id, id)).run();
	}
};
