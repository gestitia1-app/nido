import { Cron } from 'croner';
import { avisarCargosProximos } from './telegram';
import { copiaLocal } from './copias';

let iniciadas = false;

// Tareas programadas en hora de Madrid
export function iniciarTareas() {
	if (iniciadas) return;
	iniciadas = true;
	new Cron('0 9 * * *', { timezone: 'Europe/Madrid', catch: true }, () => avisarCargosProximos());
	new Cron('30 3 * * *', { timezone: 'Europe/Madrid', catch: true }, () => copiaLocal());
	// Una copia al arrancar, para no esperar a la primera noche
	void copiaLocal().catch((e) => console.error('Copia local:', e));
}
