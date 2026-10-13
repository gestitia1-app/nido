import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { categorias, cuentas, fijos } from './db/schema';
import { aCentimos } from '$lib/formato';

// Gastos típicos de una casa recién estrenada, para darlos de alta en dos toques
export const TIPICOS: Record<string, { nombre: string; categoria: string; cada: number; media?: boolean; patron?: string }> = {
	hipoteca: { nombre: 'Hipoteca', categoria: 'Hipoteca', cada: 1, patron: 'prestamo' },
	comunidad: { nombre: 'Comunidad', categoria: 'Comunidad', cada: 1 },
	luz: { nombre: 'Luz', categoria: 'Luz', cada: 1, media: true },
	agua: { nombre: 'Agua', categoria: 'Agua', cada: 2, media: true },
	gas: { nombre: 'Gas', categoria: 'Gas', cada: 1, media: true },
	internet: { nombre: 'Internet y móvil', categoria: 'Internet y móvil', cada: 1 },
	ibi: { nombre: 'IBI', categoria: 'IBI y tasas', cada: 12 },
	basuras: { nombre: 'Tasa de basuras', categoria: 'IBI y tasas', cada: 12 },
	'seguro-hogar': { nombre: 'Seguro de hogar', categoria: 'Seguros de casa', cada: 12 },
	'seguro-vida': { nombre: 'Seguro de vida', categoria: 'Seguros de casa', cada: 12 },
	alarma: { nombre: 'Alarma', categoria: 'Seguros de casa', cada: 1 }
};

export const categoriaPorNombre = (nombre: string) =>
	db.select({ id: categorias.id }).from(categorias).where(eq(categorias.nombre, nombre)).get()?.id ?? null;

const CADAS = [1, 2, 3, 6, 12];

export async function leerFormularioFijo(request: Request) {
	const f = await request.formData();
	const t = (k: string) => String(f.get(k) ?? '').trim();
	const nombre = t('nombre');
	const valor = aCentimos(t('importe'));
	const cadaMeses = Number(t('cadaMeses'));
	const proximo = t('proximo');
	const cuentaId = Number(t('cuentaId')) || null;
	if (!nombre) return { error: fail(400, { error: 'Ponle un nombre.' }) };
	if (!valor || valor <= 0) return { error: fail(400, { error: 'Escribe el importe.' }) };
	if (!CADAS.includes(cadaMeses)) return { error: fail(400, { error: 'Elige cada cuánto se cobra.' }) };
	if (!/^\d{4}-\d{2}-\d{2}$/.test(proximo)) return { error: fail(400, { error: 'Pon la fecha del próximo cargo.' }) };
	const cuenta = cuentaId ? db.select().from(cuentas).where(eq(cuentas.id, cuentaId)).get() : null;
	const ingreso = t('signo') === 'ingreso';
	return {
		valores: {
			nombre,
			clase: (t('clase') === 'suscripcion' ? 'suscripcion' : t('clase') === 'nomina' ? 'nomina' : 'fijo') as 'fijo' | 'suscripcion' | 'nomina',
			importe: ingreso ? valor : -valor,
			modoImporte: (t('modoImporte') === 'media' ? 'media' : 'fijo') as 'fijo' | 'media',
			cadaMeses,
			dia: Number(proximo.slice(8, 10)),
			proximo,
			cuentaId,
			categoriaId: Number(t('categoriaId')) || null,
			ambito: (cuenta && cuenta.titularId === null ? 'comun' : t('ambito') === 'privado' ? 'privado' : 'comun') as 'comun' | 'privado',
			patron: t('patron') || nombre.toLowerCase(),
			reservaAnual: cadaMeses >= 6,
			finOferta: /^\d{4}-\d{2}-\d{2}$/.test(t('finOferta')) ? t('finOferta') : null,
			notas: t('notas') || null
		}
	};
}

export const guardarNuevoFijo = (v: typeof fijos.$inferInsert) => db.insert(fijos).values(v).run();
export const actualizarFijo = (id: number, v: Partial<typeof fijos.$inferInsert>) =>
	db.update(fijos).set(v).where(eq(fijos.id, id)).run();
