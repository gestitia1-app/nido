import { buscarInvitacion } from '$lib/server/passkeys';

export function load({ params }) {
	const inv = buscarInvitacion(params.codigo);
	return inv ? { valida: true, nombre: inv.nombre, otroDispositivo: inv.usuarioId !== null } : { valida: false };
}
