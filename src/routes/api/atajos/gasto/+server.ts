import { arbolCategorias, cuentaPorDefecto } from '$lib/server/catalogo';
import { leerImporte, usuarioDeClave } from '$lib/server/atajos';
import { crearMovimiento } from '$lib/server/movimientos';
import { normalizar } from '$lib/server/reglas';
import { leerCuerpo, texto } from '$lib/server/respuestas';
import { avisarGastoComun } from '$lib/server/telegram';
import { euros, hoy, horaAhora } from '$lib/formato';

// Atajo "Añadir gasto". Cuerpo JSON: { "importe": "23,50", "categoria": "Restaurantes", "ambito": "común", "concepto": "Cena" }
export async function POST({ request }) {
	const u = usuarioDeClave(request);
	if (!u) return texto('Nido: la clave del atajo no es válida. Crea una nueva en Ajustes.', 401);

	const b = await leerCuerpo(request);
	const importe = leerImporte(b.importe);
	if (!importe) return texto('Nido: no he entendido el importe.', 400);

	const buscada = normalizar(String(b.categoria ?? ''));
	const todas = arbolCategorias().grupos.flatMap((g) => [...g.hijas, g]);
	const categoria = todas.find((c) => normalizar(c.nombre) === buscada);
	if (!categoria) return texto(`Nido: no conozco la categoría «${b.categoria ?? ''}».`, 400);

	const ambito = normalizar(String(b.ambito ?? 'comun')).startsWith('priv') ? 'privado' : 'comun';
	const cuenta = cuentaPorDefecto(ambito, u.id);
	if (!cuenta) return texto('Nido: primero da de alta vuestras cuentas en Ajustes.', 400);

	const concepto = String(b.concepto ?? '').trim() || null;
	const m = crearMovimiento({
		fecha: hoy(),
		hora: horaAhora(),
		importe: -importe,
		cuentaId: cuenta.id,
		categoriaId: categoria.id,
		ambito,
		comercio: concepto,
		pagadoPor: u.id,
		origen: 'atajo',
		creadoPor: u.id
	});
	void avisarGastoComun(m.id, u.id);
	return texto(`Apuntado: ${euros(importe)} · ${categoria.nombre} · ${ambito === 'comun' ? 'común' : 'privado'}`);
}
