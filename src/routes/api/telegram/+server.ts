import { timingSafeEqual } from 'node:crypto';
import { manejarActualizacion } from '$lib/server/telegram';

const iguales = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Telegram nos manda aquí cada mensaje y cada botón pulsado; el secreto prueba que viene de Telegram
export async function POST({ request }) {
	const secreto = process.env.TELEGRAM_WEBHOOK_SECRET ?? '';
	const recibido = request.headers.get('x-telegram-bot-api-secret-token') ?? '';
	if (!secreto || !iguales(secreto, recibido)) return new Response('No autorizado', { status: 401 });
	try {
		await manejarActualizacion(await request.json());
	} catch (e) {
		console.error('Telegram: error al procesar la actualización', e);
	}
	return new Response('ok');
}
