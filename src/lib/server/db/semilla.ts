import { sql } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { categorias } from './schema';
import type * as schema from './schema';

type Ambito = 'comun' | 'privado' | null;
type Hoja = [nombre: string, opciones?: { rapida?: boolean; ambito?: Ambito }];
type Grupo = {
	nombre: string;
	clase?: 'gasto' | 'ingreso';
	ambito?: Ambito;
	rapida?: boolean;
	hijas: Hoja[];
};

// Categorías de partida. Se pueden cambiar desde Ajustes; esto solo corre con la tabla vacía.
const GRUPOS: Grupo[] = [
	{
		nombre: 'Vivienda',
		ambito: 'comun',
		hijas: [['Hipoteca'], ['Comunidad'], ['IBI y tasas'], ['Seguros de casa'], ['Reformas y arreglos']]
	},
	{ nombre: 'Suministros', ambito: 'comun', hijas: [['Luz'], ['Agua'], ['Gas'], ['Internet y móvil']] },
	{
		nombre: 'Comida',
		ambito: 'comun',
		hijas: [['Súper', { rapida: true }], ['Restaurantes', { rapida: true }], ['Comida a domicilio']]
	},
	{
		nombre: 'Casa',
		ambito: 'comun',
		rapida: true,
		hijas: [['Limpieza y droguería'], ['Muebles y decoración'], ['Electrodomésticos']]
	},
	{
		nombre: 'Transporte',
		rapida: true,
		hijas: [['Combustible'], ['Transporte público'], ['Parking y peajes'], ['Taxi y VTC'], ['Coche: seguro y taller']]
	},
	{ nombre: 'Salud', rapida: true, hijas: [['Farmacia'], ['Médicos'], ['Deporte']] },
	{ nombre: 'Ocio', rapida: true, hijas: [['Viajes'], ['Planes y cultura'], ['Suscripciones', { ambito: 'comun' }]] },
	{
		nombre: 'Personal',
		ambito: 'privado',
		hijas: [['Ropa'], ['Cuidado personal'], ['Regalos']]
	},
	{ nombre: 'Otros', rapida: true, hijas: [['Compras varias'], ['Comisiones del banco'], ['Impuestos']] },
	{
		nombre: 'Ingresos',
		clase: 'ingreso',
		hijas: [['Nómina'], ['Ingresos extra'], ['Devoluciones'], ['Intereses y dividendos']]
	}
];

export function sembrar(db: BetterSQLite3Database<typeof schema>) {
	const { n } = db.select({ n: sql<number>`count(*)` }).from(categorias).get() ?? { n: 0 };
	if (n > 0) return;

	db.transaction((tx) => {
		GRUPOS.forEach((g, i) => {
			const padre = tx
				.insert(categorias)
				.values({
					nombre: g.nombre,
					clase: g.clase ?? 'gasto',
					ambitoPorDefecto: g.ambito ?? null,
					rapida: g.rapida ?? false,
					orden: i
				})
				.returning({ id: categorias.id })
				.get();
			g.hijas.forEach(([nombre, op], j) => {
				tx.insert(categorias)
					.values({
						padreId: padre.id,
						nombre,
						clase: g.clase ?? 'gasto',
						ambitoPorDefecto: op?.ambito ?? g.ambito ?? null,
						rapida: op?.rapida ?? false,
						orden: j
					})
					.run();
			});
		});
	});
}
