import { and, eq, gt } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { categorias, movimientos } from '$lib/server/db/schema';
import { bonito, buscarTarjeta, leerImporte, usuarioDeClave } from '$lib/server/atajos';
import { cuentaPorDefecto } from '$lib/server/catalogo';
import { crearMovimiento } from '$lib/server/movimientos';
import { leerCuerpo, texto } from '$lib/server/respuestas';
import { avisarGastoComun, avisarPagoPendiente } from '$lib/server/telegram';
import { euros, horaAhora, hoy } from '$lib/formato';

// Lo llama la automatización de Cartera al pagar con Apple Pay.
// Cuerpo JSON: { "importe": "41,75 €", "comercio": "Lidl", "tarjeta": "BBVA Aqua" }
export async function POST({ request }) {
	const u = usuarioDeClave(request);
	if (!u) return texto('Nido: la clave del atajo no es válida. Crea una nueva en Ajustes.', 401);

	const b = await leerCuerpo(request);
	const importe = leerImporte(b.importe ?? b.amount);
	if (!importe) return texto('Nido: no he entendido el importe del pago.', 400);
	const comercio = bonito(String(b.comercio ?? b.merchant ?? '')) || 'Pago con Apple Pay';
	const textoTarjeta = String(b.tarjeta ?? b.card ?? '').trim();
	const tarjeta = buscarTarjeta(textoTarjeta);
	const cuentaId = tarjeta?.cuentaId ?? cuentaPorDefecto('privado', u.id)?.id;
	if (!cuentaId) return texto('Nido: primero da de alta vuestras cuentas en Ajustes.', 400);

	// La automatización a veces se dispara dos veces: ignoramos el mismo pago en menos de 2 minutos
	const repetido = db
		.select({ id: movimientos.id })
		.from(movimientos)
		.where(
			and(
				eq(movimientos.pagadoPor, u.id),
				eq(movimientos.importe, -importe),
				eq(movimientos.comercioOriginal, comercio),
				eq(movimientos.origen, 'applepay'),
				gt(movimientos.creadoEn, Date.now() - 120_000)
			)
		)
		.get();
	if (repetido) return texto(`Nido: ${comercio} ${euros(importe)} ya estaba apuntado.`);

	const m = crearMovimiento({
		fecha: hoy(),
		hora: horaAhora(),
		importe: -importe,
		cuentaId,
		tarjetaId: tarjeta?.id ?? null,
		comercioOriginal: comercio,
		pagadoPor: u.id,
		origen: 'applepay',
		notas: tarjeta || !textoTarjeta ? null : `Tarjeta no reconocida: ${textoTarjeta}`,
		creadoPor: u.id
	});

	if (m.estado === 'revisado') {
		void avisarGastoComun(m.id, u.id);
		const cat = m.categoriaId
			? db.select({ n: categorias.nombre }).from(categorias).where(eq(categorias.id, m.categoriaId)).get()?.n
			: null;
		return texto(`Nido: ${comercio} ${euros(importe)} · ${cat ?? 'sin categoría'} · ${m.ambito === 'comun' ? 'común' : 'privado'}`);
	}
	void avisarPagoPendiente(m.id, u.id);
	return texto(`Nido: ${comercio} ${euros(importe)} pendiente de revisar.`);
}
