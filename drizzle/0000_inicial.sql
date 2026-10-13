CREATE TABLE `categorias` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`padre_id` integer,
	`nombre` text NOT NULL,
	`clase` text DEFAULT 'gasto' NOT NULL,
	`ambito_por_defecto` text,
	`rapida` integer DEFAULT false NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`archivada` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `claves_api` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`nombre` text NOT NULL,
	`hash` text NOT NULL,
	`creado_en` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`usado_en` integer,
	`anulado_en` integer,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `claves_api_hash_unique` ON `claves_api` (`hash`);--> statement-breakpoint
CREATE TABLE `cuentas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`banco` text NOT NULL,
	`tipo` text DEFAULT 'corriente' NOT NULL,
	`titular_id` integer,
	`saldo_inicial` integer DEFAULT 0 NOT NULL,
	`fecha_saldo_inicial` text,
	`archivada` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`titular_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `fijos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`clase` text DEFAULT 'fijo' NOT NULL,
	`importe` integer NOT NULL,
	`modo_importe` text DEFAULT 'fijo' NOT NULL,
	`cada_meses` integer DEFAULT 1 NOT NULL,
	`dia` integer NOT NULL,
	`proximo` text NOT NULL,
	`cuenta_id` integer,
	`categoria_id` integer,
	`ambito` text DEFAULT 'comun' NOT NULL,
	`usuario_id` integer,
	`patron` text,
	`reserva_anual` integer DEFAULT false NOT NULL,
	`fin_oferta` text,
	`notas` text,
	`activo` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`cuenta_id`) REFERENCES `cuentas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `invitaciones` (
	`codigo_hash` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`usuario_id` integer,
	`caduca` integer NOT NULL,
	`usado_en` integer,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `meses` (
	`mes` text PRIMARY KEY NOT NULL,
	`presupuesto_comun` integer DEFAULT 0 NOT NULL,
	`reparto` text,
	`estado` text DEFAULT 'abierto' NOT NULL,
	`cerrado_en` integer,
	`cerrado_por` integer,
	FOREIGN KEY (`cerrado_por`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `movimientos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fecha` text NOT NULL,
	`hora` text,
	`importe` integer NOT NULL,
	`tipo` text DEFAULT 'gasto' NOT NULL,
	`cuenta_id` integer NOT NULL,
	`tarjeta_id` integer,
	`comercio_original` text,
	`comercio` text,
	`concepto` text,
	`categoria_id` integer,
	`ambito` text NOT NULL,
	`pagado_por` integer,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`conciliado` integer DEFAULT false NOT NULL,
	`origen` text NOT NULL,
	`huella` text,
	`fijo_id` integer,
	`grupo_traspaso` text,
	`notas` text,
	`creado_por` integer,
	`creado_en` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`actualizado_en` integer,
	`borrado_en` integer,
	FOREIGN KEY (`cuenta_id`) REFERENCES `cuentas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tarjeta_id`) REFERENCES `tarjetas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`pagado_por`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`fijo_id`) REFERENCES `fijos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`creado_por`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `mov_fecha` ON `movimientos` (`fecha`);--> statement-breakpoint
CREATE INDEX `mov_estado` ON `movimientos` (`estado`);--> statement-breakpoint
CREATE UNIQUE INDEX `mov_huella` ON `movimientos` (`huella`);--> statement-breakpoint
CREATE TABLE `nominas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer NOT NULL,
	`neto` integer NOT NULL,
	`pagas` integer DEFAULT 12 NOT NULL,
	`desde` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `passkeys` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` integer NOT NULL,
	`clave_publica` blob NOT NULL,
	`contador` integer DEFAULT 0 NOT NULL,
	`transportes` text,
	`dispositivo` text,
	`creado_en` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`usado_en` integer,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `registro` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`usuario_id` integer,
	`accion` text NOT NULL,
	`entidad` text NOT NULL,
	`entidad_id` text,
	`datos` text,
	`en` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `reglas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patron` text NOT NULL,
	`cuenta_id` integer,
	`importe_min` integer,
	`importe_max` integer,
	`comercio` text,
	`categoria_id` integer,
	`ambito` text,
	`usuario_id` integer,
	`aciertos` integer DEFAULT 0 NOT NULL,
	`creado_en` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`cuenta_id`) REFERENCES `cuentas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sesiones` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` integer NOT NULL,
	`caduca` integer NOT NULL,
	`creado_en` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tarjetas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cuenta_id` integer NOT NULL,
	`nombre_cartera` text NOT NULL,
	`ultimos4` text,
	`usuario_id` integer,
	FOREIGN KEY (`cuenta_id`) REFERENCES `cuentas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`telegram_chat_id` text,
	`creado_en` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
