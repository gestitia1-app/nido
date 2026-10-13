import { alMes, listarFijos, proximosCargos } from '$lib/server/fijos';
import { TIPICOS } from '$lib/server/fijosForm';
import { hoy } from '$lib/formato';

export function load() {
	const fijos = listarFijos();
	const gastosComunes = fijos.filter((f) => f.importe < 0 && f.ambito === 'comun');
	const yaDados = new Set(fijos.map((f) => f.nombre.toLowerCase()));
	return {
		hoy: hoy(),
		fijos,
		totalMes: gastosComunes.reduce((s, f) => s + alMes(f), 0),
		reservaMes: gastosComunes.filter((f) => f.cadaMeses >= 6).reduce((s, f) => s + alMes(f), 0),
		proximos: proximosCargos(hoy(), 30),
		tipicos: Object.entries(TIPICOS)
			.filter(([, t]) => !yaDados.has(t.nombre.toLowerCase()))
			.map(([clave, t]) => ({ clave, nombre: t.nombre }))
	};
}
