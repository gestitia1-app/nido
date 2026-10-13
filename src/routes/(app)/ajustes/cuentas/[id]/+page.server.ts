import { error, fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { cuentas } from '$lib/server/db/schema';
import { saldoCuenta } from '$lib/server/bote';
import { listarUsuarios } from '$lib/server/catalogo';
import { aCentimos } from '$lib/formato';

export function load({ params }) {
	const c = db.select().from(cuentas).where(eq(cuentas.id, Number(params.id))).get();
	if (!c || c.archivada) error(404, 'Esta cuenta no existe.');
	return { c, saldo: saldoCuenta(c.id), usuarios: listarUsuarios() };
}

export const actions = {
	default: async ({ request, params }) => {
		const f = await request.formData();
		const t = (k: string) => String(f.get(k) ?? '').trim();
		const fecha = t('fecha');
		if (!t('nombre') || !t('banco')) return fail(400, { error: 'Pon el nombre y el banco.' });
		if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fail(400, { error: 'Pon la fecha del saldo.' });
		db.update(cuentas)
			.set({
				nombre: t('nombre'),
				banco: t('banco'),
				titularId: t('titular') === 'comun' ? null : Number(t('titular')),
				saldoInicial: aCentimos(t('saldo')) ?? 0,
				fechaSaldoInicial: fecha
			})
			.where(eq(cuentas.id, Number(params.id)))
			.run();
		redirect(303, '/ajustes');
	}
};
