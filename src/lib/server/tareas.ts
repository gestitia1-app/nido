import { Cron } from 'croner';
import { avisarCargosProximos } from './telegram';

let iniciadas = false;

// Tareas programadas en hora de Madrid
export function iniciarTareas() {
	if (iniciadas) return;
	iniciadas = true;
	new Cron('0 9 * * *', { timezone: 'Europe/Madrid', catch: true }, () => avisarCargosProximos());
}
