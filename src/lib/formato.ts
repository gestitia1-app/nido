// Formato español: 1.284,60 €. Intl con useGrouping 'always' agrupa también los miles (es-ES no lo hace por defecto).
const nf = new Intl.NumberFormat('es-ES', {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
	useGrouping: 'always'
} as Intl.NumberFormatOptions);

export const euros = (centimos: number) => `${nf.format(centimos / 100)} €`;

// Gasto en positivo, ingreso con +
export const importeVisible = (centimos: number) =>
	centimos > 0 ? `+${euros(centimos)}` : euros(Math.abs(centimos));

// "23,5" / "23.50" / "1.234,56" → céntimos
export function aCentimos(texto: string): number | null {
	const limpio = texto.replace(/[€\s]/g, '');
	if (!limpio) return null;
	const normal = limpio.includes(',') ? limpio.replace(/\./g, '').replace(',', '.') : limpio;
	const n = Number(normal);
	return Number.isFinite(n) ? Math.round(n * 100) : null;
}

const fmtDia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' });
export const hoy = () => fmtDia.format(new Date());
export const mesDe = (fecha: string) => fecha.slice(0, 7);

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const diaCorto = (fecha: string) => `${Number(fecha.slice(8, 10))} ${MESES.at(Number(fecha.slice(5, 7)) - 1)}`;
export const nombreMes = (mes: string) => MESES_LARGOS.at(Number(mes.slice(5, 7)) - 1) ?? mes;

export function diaRelativo(fecha: string) {
	const h = hoy();
	if (fecha === h) return 'Hoy';
	const ayer = fmtDia.format(new Date(Date.now() - 864e5));
	if (fecha === ayer) return 'Ayer';
	return diaCorto(fecha);
}

export const inicial = (texto: string | null | undefined) => (texto?.trim()[0] ?? '·').toUpperCase();

const fmtHora = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const horaAhora = () => fmtHora.format(new Date());
