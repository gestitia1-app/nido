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

// Importe escrito a mano → céntimos. Entiende "23,5", "23.50", "1.234,56", "2.350" (miles), "-12,30"
export function aCentimos(texto: string): number | null {
	let t = texto.replace(/[€\s]/g, '');
	const negativo = t.startsWith('-');
	t = t.replace(/[^\d.,]/g, '');
	if (!t) return null;
	const coma = t.lastIndexOf(',');
	const punto = t.lastIndexOf('.');
	if (coma >= 0 && punto >= 0) {
		// Con los dos, el que va al final es el decimal
		t = coma > punto ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
	} else if (coma >= 0 || punto >= 0) {
		const sep = coma >= 0 ? ',' : '.';
		const partes = t.split(sep);
		// Un solo separador con 3 cifras detrás ("2.350") o varios ("1.234.567") son miles
		t = partes.length === 2 && partes[1].length !== 3 ? partes.join('.') : partes.join('');
	}
	const n = Number(t);
	return Number.isFinite(n) ? Math.round(n * 100) * (negativo ? -1 : 1) : null;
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
