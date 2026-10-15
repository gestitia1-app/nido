import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text, uniqueIndex, index, blob } from 'drizzle-orm/sqlite-core';

// Importes siempre en céntimos (enteros). Fechas de calendario como texto 'YYYY-MM-DD'
// en hora de Madrid; marcas de tiempo como milisegundos Unix.

const ahora = sql`(unixepoch() * 1000)`;

export const usuarios = sqliteTable('usuarios', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	nombre: text('nombre').notNull(),
	telegramChatId: text('telegram_chat_id'),
	creadoEn: integer('creado_en').notNull().default(ahora)
});

export const passkeys = sqliteTable('passkeys', {
	id: text('id').primaryKey(), // credential id en base64url
	usuarioId: integer('usuario_id')
		.notNull()
		.references(() => usuarios.id),
	clavePublica: blob('clave_publica', { mode: 'buffer' }).notNull(),
	contador: integer('contador').notNull().default(0),
	transportes: text('transportes'), // JSON
	dispositivo: text('dispositivo'),
	creadoEn: integer('creado_en').notNull().default(ahora),
	usadoEn: integer('usado_en')
});

export const sesiones = sqliteTable('sesiones', {
	id: text('id').primaryKey(), // hash SHA-256 del token de la cookie
	usuarioId: integer('usuario_id')
		.notNull()
		.references(() => usuarios.id),
	caduca: integer('caduca').notNull(),
	creadoEn: integer('creado_en').notNull().default(ahora)
});

// Invitaciones de un solo uso para dar de alta a cada persona y su primera passkey.
export const invitaciones = sqliteTable('invitaciones', {
	codigoHash: text('codigo_hash').primaryKey(),
	nombre: text('nombre').notNull(),
	usuarioId: integer('usuario_id').references(() => usuarios.id), // para añadir un dispositivo a alguien que ya existe
	caduca: integer('caduca').notNull(),
	usadoEn: integer('usado_en')
});

// Claves para los atajos del iPhone y del Mac, una por dispositivo.
export const clavesApi = sqliteTable('claves_api', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	usuarioId: integer('usuario_id')
		.notNull()
		.references(() => usuarios.id),
	nombre: text('nombre').notNull(),
	hash: text('hash').notNull().unique(),
	creadoEn: integer('creado_en').notNull().default(ahora),
	usadoEn: integer('usado_en'),
	anuladoEn: integer('anulado_en')
});

export const cuentas = sqliteTable('cuentas', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	nombre: text('nombre').notNull(),
	banco: text('banco').notNull(),
	tipo: text('tipo', { enum: ['corriente', 'ahorro', 'inversion', 'efectivo', 'prestamo'] })
		.notNull()
		.default('corriente'),
	// null = cuenta común (el bote)
	titularId: integer('titular_id').references(() => usuarios.id),
	saldoInicial: integer('saldo_inicial').notNull().default(0),
	fechaSaldoInicial: text('fecha_saldo_inicial'),
	archivada: integer('archivada', { mode: 'boolean' }).notNull().default(false)
});

export const tarjetas = sqliteTable('tarjetas', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	cuentaId: integer('cuenta_id')
		.notNull()
		.references(() => cuentas.id),
	// Nombre con el que aparece en Cartera; es lo que manda la automatización de Apple Pay
	nombreCartera: text('nombre_cartera').notNull(),
	ultimos4: text('ultimos4'),
	usuarioId: integer('usuario_id').references(() => usuarios.id)
});

export const categorias = sqliteTable('categorias', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	padreId: integer('padre_id'),
	nombre: text('nombre').notNull(),
	clase: text('clase', { enum: ['gasto', 'ingreso'] })
		.notNull()
		.default('gasto'),
	ambitoPorDefecto: text('ambito_por_defecto', { enum: ['comun', 'privado'] }),
	rapida: integer('rapida', { mode: 'boolean' }).notNull().default(false), // aparece en los atajos
	orden: integer('orden').notNull().default(0),
	archivada: integer('archivada', { mode: 'boolean' }).notNull().default(false)
});

export const reglas = sqliteTable('reglas', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	patron: text('patron').notNull(), // texto en minúsculas que debe contener el comercio o concepto
	cuentaId: integer('cuenta_id').references(() => cuentas.id),
	importeMin: integer('importe_min'),
	importeMax: integer('importe_max'),
	comercio: text('comercio'),
	categoriaId: integer('categoria_id').references(() => categorias.id),
	ambito: text('ambito', { enum: ['comun', 'privado'] }),
	usuarioId: integer('usuario_id').references(() => usuarios.id), // null = regla de los dos
	aciertos: integer('aciertos').notNull().default(0),
	creadoEn: integer('creado_en').notNull().default(ahora)
});

export const fijos = sqliteTable('fijos', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	nombre: text('nombre').notNull(),
	clase: text('clase', { enum: ['fijo', 'suscripcion', 'nomina', 'prestamo'] })
		.notNull()
		.default('fijo'),
	importe: integer('importe').notNull(), // previsto, en céntimos y con signo
	modoImporte: text('modo_importe', { enum: ['fijo', 'media'] })
		.notNull()
		.default('fijo'),
	cadaMeses: integer('cada_meses').notNull().default(1), // 1 mensual, 2 bimestral, 12 anual
	dia: integer('dia').notNull(), // día del mes en que se cobra
	proximo: text('proximo').notNull(), // próxima fecha de cargo
	cuentaId: integer('cuenta_id').references(() => cuentas.id),
	categoriaId: integer('categoria_id').references(() => categorias.id),
	ambito: text('ambito', { enum: ['comun', 'privado'] })
		.notNull()
		.default('comun'),
	usuarioId: integer('usuario_id').references(() => usuarios.id),
	patron: text('patron'), // para emparejar con movimientos reales
	reservaAnual: integer('reserva_anual', { mode: 'boolean' }).notNull().default(false),
	finOferta: text('fin_oferta'),
	notas: text('notas'),
	activo: integer('activo', { mode: 'boolean' }).notNull().default(true)
});

export const movimientos = sqliteTable(
	'movimientos',
	{
		id: integer('id').primaryKey({ autoIncrement: true }),
		fecha: text('fecha').notNull(),
		hora: text('hora'),
		importe: integer('importe').notNull(), // negativo = gasto, positivo = ingreso
		tipo: text('tipo', { enum: ['gasto', 'ingreso', 'traspaso', 'aportacion', 'liquidacion'] })
			.notNull()
			.default('gasto'),
		cuentaId: integer('cuenta_id')
			.notNull()
			.references(() => cuentas.id),
		tarjetaId: integer('tarjeta_id').references(() => tarjetas.id),
		comercioOriginal: text('comercio_original'),
		comercio: text('comercio'),
		concepto: text('concepto'),
		categoriaId: integer('categoria_id').references(() => categorias.id),
		ambito: text('ambito', { enum: ['comun', 'privado'] }).notNull(),
		pagadoPor: integer('pagado_por').references(() => usuarios.id),
		estado: text('estado', { enum: ['pendiente', 'revisado'] })
			.notNull()
			.default('pendiente'),
		conciliado: integer('conciliado', { mode: 'boolean' }).notNull().default(false),
		origen: text('origen', { enum: ['applepay', 'manual', 'atajo', 'extracto', 'fijo', 'telegram'] }).notNull(),
		huella: text('huella'),
		fijoId: integer('fijo_id').references(() => fijos.id),
		grupoTraspaso: text('grupo_traspaso'),
		notas: text('notas'),
		creadoPor: integer('creado_por').references(() => usuarios.id),
		creadoEn: integer('creado_en').notNull().default(ahora),
		actualizadoEn: integer('actualizado_en'),
		borradoEn: integer('borrado_en')
	},
	(t) => [
		index('mov_fecha').on(t.fecha),
		index('mov_estado').on(t.estado),
		uniqueIndex('mov_huella').on(t.huella)
	]
);

// Nóminas: base del reparto proporcional
export const nominas = sqliteTable('nominas', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	usuarioId: integer('usuario_id')
		.notNull()
		.references(() => usuarios.id),
	neto: integer('neto').notNull(), // neto mensual en céntimos
	pagas: integer('pagas').notNull().default(12),
	desde: text('desde').notNull()
});

// Un registro por mes: el reparto se congela al cerrarlo
export const meses = sqliteTable('meses', {
	mes: text('mes').primaryKey(), // 'YYYY-MM'
	presupuestoComun: integer('presupuesto_comun').notNull().default(0),
	reparto: text('reparto'), // JSON { [usuarioId]: puntos básicos (5160 = 51,60 %) }
	estado: text('estado', { enum: ['abierto', 'cerrado'] })
		.notNull()
		.default('abierto'),
	cerradoEn: integer('cerrado_en'),
	cerradoPor: integer('cerrado_por').references(() => usuarios.id)
});

export const registro = sqliteTable('registro', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	usuarioId: integer('usuario_id').references(() => usuarios.id),
	accion: text('accion').notNull(),
	entidad: text('entidad').notNull(),
	entidadId: text('entidad_id'),
	datos: text('datos'),
	en: integer('en').notNull().default(ahora)
});

// Ajustes sueltos clave-valor (chat del grupo de Telegram, códigos de vinculación, último aviso enviado…)
export const ajustes = sqliteTable('ajustes', {
	clave: text('clave').primaryKey(),
	valor: text('valor').notNull()
});

// Presupuesto mensual por categoría de gasto común. Sin tope (null) solo se enseña lo gastado.
export const presupuestos = sqliteTable('presupuestos', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	categoriaId: integer('categoria_id')
		.notNull()
		.unique()
		.references(() => categorias.id),
	tope: integer('tope'),
	orden: integer('orden').notNull().default(0),
	creadoEn: integer('creado_en').notNull().default(ahora)
});
