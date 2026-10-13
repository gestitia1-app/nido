import { eq, like } from 'drizzle-orm';
import { db } from './db';
import { ajustes } from './db/schema';

export const leerAjuste = (clave: string) => db.select().from(ajustes).where(eq(ajustes.clave, clave)).get()?.valor ?? null;

export const guardarAjuste = (clave: string, valor: string) =>
	db.insert(ajustes).values({ clave, valor }).onConflictDoUpdate({ target: ajustes.clave, set: { valor } }).run();

export const borrarAjuste = (clave: string) => db.delete(ajustes).where(eq(ajustes.clave, clave)).run();

export const borrarAjustesQueEmpiezan = (prefijo: string) => db.delete(ajustes).where(like(ajustes.clave, `${prefijo}%`)).run();
