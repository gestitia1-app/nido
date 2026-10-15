import { eq } from 'drizzle-orm';
import { db } from './db';
import { categorias, usuarios } from './db/schema';
import { borrarAjuste, guardarAjuste, leerAjuste } from './ajustes';
import { tokenAleatorio } from './auth';
import { arbolCategorias, cuentaPorDefecto } from './catalogo';
import { deudaDelBote } from './bote';
import { proximosCargos } from './fijos';
import { crearMovimiento, listarPendientes, obtener, revisar } from './movimientos';
import { leerImporte } from './atajos';
import { normalizar } from './reglas';
import { gastoComunMes } from './resumen';
import { gastadoEnCategoria, presupuestosDeCategoria } from './presupuestos';
import { euros, horaAhora, hoy, mesDe, nombreMes } from '$lib/formato';

// Gastos comunes a partir de este importe se avisan al grupo
const UMBRAL_GASTO_GRANDE = 10000;

const token = () => process.env.TELEGRAM_BOT_TOKEN ?? '';
export const telegramActivo = () => token().length > 0;

type Boton = { text: string; callback_data?: string; url?: string };

async function api(metodo: string, cuerpo: Record<string, unknown>) {
	if (!telegramActivo()) return null;
	try {
		const r = await fetch(`https://api.telegram.org/bot${token()}/${metodo}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(cuerpo)
		});
		const j = await r.json();
		if (!j.ok) console.error(`Telegram ${metodo}: ${j.description}`);
		return j.ok ? j.result : null;
	} catch (e) {
		console.error(`Telegram ${metodo}:`, e);
		return null;
	}
}

const h = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const teclado = (botones?: Boton[][]) => (botones ? { inline_keyboard: botones } : undefined);

export const enviar = (chatId: string | number, texto: string, botones?: Boton[][]) =>
	api('sendMessage', { chat_id: chatId, text: texto, parse_mode: 'HTML', reply_markup: teclado(botones), link_preview_options: { is_disabled: true } });

const editar = (chatId: string | number, mensajeId: number, texto: string, botones?: Boton[][]) =>
	api('editMessageText', { chat_id: chatId, message_id: mensajeId, text: texto, parse_mode: 'HTML', reply_markup: teclado(botones) });

let nombreBot: string | null = null;
export async function usuarioBot() {
	if (!nombreBot) nombreBot = (await api('getMe', {}))?.username ?? null;
	return nombreBot;
}

export async function configurarWebhook() {
	const origen = process.env.ORIGIN;
	const secreto = process.env.TELEGRAM_WEBHOOK_SECRET;
	if (!telegramActivo() || !origen || !secreto) return;
	await api('setWebhook', { url: `${origen}/api/telegram`, secret_token: secreto, allowed_updates: ['message', 'callback_query'] });
	await api('setMyCommands', {
		commands: [
			{ command: 'gasto', description: 'Apuntar un gasto: /gasto 23,5 restaurantes cena' },
			{ command: 'resumen', description: 'Cómo vamos este mes' },
			{ command: 'pendientes', description: 'Lo que falta por revisar' }
		]
	});
}

// --- Vincular personas y el grupo con un código de un solo uso (30 minutos) ---

export function crearCodigoVinculo(destino: 'usuario' | 'grupo', usuarioId: number) {
	const codigo = tokenAleatorio(9);
	guardarAjuste(`tg_codigo_${codigo}`, JSON.stringify({ destino, usuarioId, caduca: Date.now() + 30 * 60 * 1000 }));
	return codigo;
}

function usarCodigo(codigo: string) {
	const clave = `tg_codigo_${codigo}`;
	const v = leerAjuste(clave);
	if (!v) return null;
	borrarAjuste(clave);
	const d = JSON.parse(v) as { destino: 'usuario' | 'grupo'; usuarioId: number; caduca: number };
	return d.caduca > Date.now() ? d : null;
}

export const chatGrupo = () => leerAjuste('tg_grupo');
const chatDe = (usuarioId: number) =>
	db.select({ c: usuarios.telegramChatId }).from(usuarios).where(eq(usuarios.id, usuarioId)).get()?.c ?? null;
const usuarioDeChat = (chatId: string) =>
	db.select({ id: usuarios.id, nombre: usuarios.nombre }).from(usuarios).where(eq(usuarios.telegramChatId, chatId)).get() ?? null;
export const desvincular = (usuarioId: number) =>
	db.update(usuarios).set({ telegramChatId: null }).where(eq(usuarios.id, usuarioId)).run();

// --- Avisos ---

function tecladoCategorias(movId: number, ambito: 'c' | 'p'): Boton[][] {
	const filas: Boton[][] = [];
	arbolCategorias().rapidas.forEach((c, i) => {
		if (i % 3 === 0) filas.push([]);
		filas.at(-1)!.push({ text: c.nombre, callback_data: `c:${movId}:${ambito}:${c.id}` });
	});
	if (process.env.ORIGIN?.startsWith('https://')) filas.push([{ text: 'Otra, en la app', url: `${process.env.ORIGIN}/movimientos/${movId}` }]);
	return filas;
}

export async function avisarPagoPendiente(movId: number, usuarioId: number) {
	const chat = chatDe(usuarioId);
	const m = obtener(movId, usuarioId);
	if (!chat || !m) return;
	const cabecera = `<b>Pago con Apple Pay</b>\n${h(m.comercio ?? 'Sin comercio')} · ${euros(-m.importe)} · ${h(m.tarjeta ?? m.cuenta)}`;
	if (m.cuentaComun) return enviar(chat, `${cabecera}\nSale de la cuenta común. ¿Qué categoría?`, tecladoCategorias(movId, 'c'));
	return enviar(chat, `${cabecera}\n¿Cómo lo apunto?`, [
		[
			{ text: 'Común', callback_data: `a:${movId}:c` },
			{ text: 'Privado', callback_data: `a:${movId}:p` }
		]
	]);
}

export async function avisarGastoComun(movId: number, usuarioId: number) {
	const grupo = chatGrupo();
	const m = obtener(movId, usuarioId);
	if (!grupo || !m || m.ambito !== 'comun' || m.importe >= 0) return;
	await comprobarPresupuestos(grupo, m.categoriaId, m.fecha.slice(0, 7));
	if (-m.importe < UMBRAL_GASTO_GRANDE) return;
	await enviar(
		grupo,
		`<b>${h(m.pagador ?? 'Alguien')}</b> ha apuntado ${euros(-m.importe)} en ${h(m.categoria ?? 'sin categoría')}${m.comercio ? ` (${h(m.comercio)})` : ''}.`
	);
}

// Aviso al grupo al llegar al 80 % y al 100 % del tope de una categoría, una vez por mes y umbral
async function comprobarPresupuestos(grupo: string, categoriaId: number | null, mes: string) {
	if (!categoriaId) return;
	for (const p of presupuestosDeCategoria(categoriaId)) {
		if (!p.tope) continue;
		const gastado = gastadoEnCategoria(p.categoriaId, mes);
		const umbral = gastado >= p.tope ? 100 : gastado >= p.tope * 0.8 ? 80 : 0;
		if (!umbral) continue;
		const clave = `tg_presupuesto_${p.categoriaId}_${mes}_${umbral}`;
		if (leerAjuste(clave)) continue;
		guardarAjuste(clave, '1');
		const nombre = db.select({ n: categorias.nombre }).from(categorias).where(eq(categorias.id, p.categoriaId)).get()?.n ?? '';
		const pct = Math.round((gastado / p.tope) * 100);
		await enviar(
			grupo,
			umbral === 100
				? `<b>${h(nombre)}</b>: ${euros(gastado)} de ${euros(p.tope)}. Ya habéis llegado al tope de este mes (${pct} %).`
				: `<b>${h(nombre)}</b>: ${euros(gastado)} de ${euros(p.tope)} (${pct} %). Os queda ${euros(p.tope - gastado)} este mes.`
		);
	}
}

// Cada mañana: cargos fijos comunes que se cobran pasado mañana
export async function avisarCargosProximos() {
	const grupo = chatGrupo();
	if (!grupo) return;
	const objetivo = new Date(Date.parse(`${hoy()}T12:00:00Z`) + 2 * 864e5).toISOString().slice(0, 10);
	for (const f of proximosCargos(hoy(), 2).filter((x) => x.ambito === 'comun' && x.proximo === objetivo)) {
		const clave = `tg_aviso_fijo_${f.id}_${f.proximo}`;
		if (leerAjuste(clave)) continue;
		await enviar(grupo, `Pasado mañana se cobra <b>${h(f.nombre)}</b>: ${f.modoImporte === 'media' ? 'unos ' : ''}${euros(-f.importe)} de ${h(f.cuenta ?? 'la cuenta común')}.`);
		guardarAjuste(clave, '1');
	}
}

// --- Mensajes y botones que llegan ---

function resumen(usuarioId: number | null) {
	const mes = mesDe(hoy());
	const nombre = nombreMes(mes);
	let texto = `<b>${nombre[0].toUpperCase()}${nombre.slice(1)}</b>: ${euros(gastoComunMes(mes))} de gasto común.`;
	const prox = proximosCargos(hoy(), 7).filter((f) => f.ambito === 'comun')[0];
	if (prox) texto += `\nPróximo cargo: ${h(prox.nombre)}, ${euros(-prox.importe)} el ${Number(prox.proximo.slice(8, 10))}.`;
	if (usuarioId !== null) {
		const n = listarPendientes(usuarioId).length;
		texto += n ? `\nPor revisar: ${n}.` : '\nNo hay nada por revisar.';
	}
	return texto;
}

function apuntarDesdeTexto(usuarioId: number, resto: string) {
	const palabras = resto.trim().split(/\s+/).filter(Boolean);
	const importe = leerImporte(palabras.shift() ?? '');
	if (!importe) return 'Escribe el importe primero: /gasto 23,5 restaurantes cena';
	let ambito: 'comun' | 'privado' = 'comun';
	const sinAmbito = palabras.filter((p) => {
		const n = normalizar(p);
		if (n === 'privado') ambito = 'privado';
		return n !== 'privado' && n !== 'comun';
	});
	const todas = arbolCategorias().grupos.flatMap((g) => [...g.hijas, g]).filter((c) => c.clase === 'gasto');
	// La categoría puede tener varias palabras: probamos de la más larga a la más corta
	let categoria = null;
	let usadas = 0;
	for (let n = Math.min(4, sinAmbito.length); n > 0 && !categoria; n--) {
		const intento = normalizar(sinAmbito.slice(0, n).join(' '));
		categoria = todas.find((c) => normalizar(c.nombre) === intento) ?? null;
		usadas = n;
	}
	if (!categoria) return `No reconozco la categoría. Prueba con: ${arbolCategorias().rapidas.map((c) => c.nombre.toLowerCase()).join(', ')}.`;
	const cuenta = cuentaPorDefecto(ambito, usuarioId);
	if (!cuenta) return 'Primero da de alta vuestras cuentas en Nido → Ajustes.';
	const concepto = sinAmbito.slice(usadas).join(' ') || null;
	const m = crearMovimiento({
		fecha: hoy(),
		hora: horaAhora(),
		importe: -importe,
		cuentaId: cuenta.id,
		categoriaId: categoria.id,
		ambito,
		comercio: concepto,
		pagadoPor: usuarioId,
		origen: 'telegram',
		creadoPor: usuarioId
	});
	void avisarGastoComun(m.id, usuarioId);
	return `Apuntado: ${euros(importe)} · ${h(categoria.nombre)} · ${ambito === 'comun' ? 'común' : 'privado'}${concepto ? ` (${h(concepto)})` : ''}`;
}

type Actualizacion = {
	message?: { chat: { id: number; type: string }; text?: string };
	callback_query?: { id: string; data?: string; message?: { chat: { id: number }; message_id: number } };
};

export async function manejarActualizacion(u: Actualizacion) {
	if (u.callback_query) return manejarBoton(u.callback_query);
	const msg = u.message;
	if (!msg?.text) return;
	const chatId = String(msg.chat.id);
	const [comandoCompleto, ...args] = msg.text.trim().split(/\s+/);
	const comando = comandoCompleto.split('@')[0].toLowerCase();
	const esGrupo = msg.chat.type === 'group' || msg.chat.type === 'supergroup';

	if (esGrupo) {
		if (comando === '/grupo' && args[0]) {
			const v = usarCodigo(args[0]);
			if (v?.destino !== 'grupo') return enviar(chatId, 'Ese código no vale o ha caducado. Genera otro en Nido → Ajustes.');
			guardarAjuste('tg_grupo', chatId);
			return enviar(chatId, 'Hecho. Este grupo recibirá los avisos comunes de Nido.');
		}
		if (chatId !== chatGrupo()) return;
		if (comando === '/resumen') return enviar(chatId, resumen(null));
		return;
	}

	if (comando === '/start' && args[0]) {
		const v = usarCodigo(args[0]);
		if (v?.destino !== 'usuario') return enviar(chatId, 'Ese enlace no vale o ha caducado. Genera otro en Nido → Ajustes.');
		db.update(usuarios).set({ telegramChatId: chatId }).where(eq(usuarios.id, v.usuarioId)).run();
		const nombre = db.select({ n: usuarios.nombre }).from(usuarios).where(eq(usuarios.id, v.usuarioId)).get()?.n ?? '';
		return enviar(chatId, `Hecho, ${h(nombre)}. Te escribiré aquí cuando un pago necesite que lo revises.`);
	}

	const yo = usuarioDeChat(chatId);
	if (!yo) return enviar(chatId, 'Hola. Para conectar tu Telegram, entra en Nido → Ajustes → Telegram.');
	if (comando === '/gasto') return enviar(chatId, apuntarDesdeTexto(yo.id, args.join(' ')));
	if (comando === '/resumen') return enviar(chatId, resumen(yo.id));
	if (comando === '/pendientes') {
		const p = listarPendientes(yo.id);
		if (!p.length) return enviar(chatId, 'No hay nada por revisar.');
		const lineas = p.slice(0, 10).map((m) => `· ${h(m.comercio ?? 'Sin concepto')} ${euros(Math.abs(m.importe))}`);
		return enviar(chatId, `<b>Por revisar</b>\n${lineas.join('\n')}`, process.env.ORIGIN?.startsWith('https://') ? [[{ text: 'Abrir Nido', url: `${process.env.ORIGIN}/movimientos` }]] : undefined);
	}
	return enviar(chatId, 'Puedo apuntar un gasto (/gasto 23,5 restaurantes cena), darte el /resumen del mes o enseñarte lo que está en /pendientes.');
}

async function manejarBoton(q: NonNullable<Actualizacion['callback_query']>) {
	const responder = (texto?: string) => api('answerCallbackQuery', { callback_query_id: q.id, text: texto });
	const chatId = q.message ? String(q.message.chat.id) : null;
	const yo = chatId ? usuarioDeChat(chatId) : null;
	if (!yo || !q.message || !q.data) return responder('No te reconozco. Conecta tu Telegram desde Nido.');

	const [tipo, idTxt, amb, catTxt] = q.data.split(':');
	const m = obtener(Number(idTxt), yo.id);
	if (!m) return responder('Este movimiento ya no existe.');
	if (m.estado === 'revisado') {
		await editar(chatId!, q.message.message_id, `${h(m.comercio ?? 'Movimiento')} · ${euros(-m.importe)}: ya estaba revisado.`);
		return responder();
	}
	const ambito = amb === 'c' ? 'comun' : 'privado';
	const cabecera = `${h(m.comercio ?? 'Pago')} · ${euros(-m.importe)} · ${ambito === 'comun' ? 'común' : 'privado'}`;

	if (tipo === 'a') {
		await editar(chatId!, q.message.message_id, `${cabecera}\n¿Qué categoría?`, tecladoCategorias(m.id, amb === 'c' ? 'c' : 'p'));
		return responder();
	}
	if (tipo === 'c') {
		const categoriaId = Number(catTxt);
		revisar(m.id, yo.id, { ambito, categoriaId, recordar: true });
		const final = obtener(m.id, yo.id);
		let texto = `Apuntado: <b>${h(final?.categoria ?? '')} · ${ambito === 'comun' ? 'común' : 'privado'}</b>\n${h(m.comercio ?? '')} · ${euros(-m.importe)}`;
		if (ambito === 'comun' && !m.cuentaComun) texto += `\nEl bote te debe ${euros(Math.max(deudaDelBote(yo.id), 0))} en total.`;
		if (m.comercio) texto += `\nA partir de ahora, ${h(m.comercio)} se apunta así solo.`;
		await editar(chatId!, q.message.message_id, texto);
		void avisarGastoComun(m.id, yo.id);
		return responder('Apuntado');
	}
	return responder();
}
