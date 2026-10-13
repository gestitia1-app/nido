import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { and, eq, isNull } from 'drizzle-orm';
import type { Cookies } from '@sveltejs/kit';
import { db } from './db';
import { invitaciones, passkeys, registro, usuarios } from './db/schema';
import { guardarReto, relyingParty, sacarReto, sha256 } from './auth';

export function buscarInvitacion(codigo: string) {
	const inv = db
		.select()
		.from(invitaciones)
		.where(and(eq(invitaciones.codigoHash, sha256(codigo)), isNull(invitaciones.usadoEn)))
		.get();
	if (!inv || inv.caduca < Date.now()) return null;
	return inv;
}

export async function opcionesAlta(url: URL, cookies: Cookies, codigo: string) {
	const inv = buscarInvitacion(codigo);
	if (!inv) return null;
	const { rpID, rpName } = relyingParty(url);
	const existentes = inv.usuarioId
		? db.select({ id: passkeys.id }).from(passkeys).where(eq(passkeys.usuarioId, inv.usuarioId)).all()
		: [];
	const opciones = await generateRegistrationOptions({
		rpName,
		rpID,
		userName: inv.nombre,
		userDisplayName: inv.nombre,
		attestationType: 'none',
		excludeCredentials: existentes.map((p) => ({ id: p.id })),
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
	});
	guardarReto(cookies, opciones.challenge);
	return opciones;
}

export async function verificarAlta(
	url: URL,
	cookies: Cookies,
	codigo: string,
	respuesta: RegistrationResponseJSON,
	dispositivo: string
) {
	const inv = buscarInvitacion(codigo);
	const reto = sacarReto(cookies);
	if (!inv || !reto) return null;
	const { origin, rpID } = relyingParty(url);
	const v = await verifyRegistrationResponse({
		response: respuesta,
		expectedChallenge: reto,
		expectedOrigin: origin,
		expectedRPID: rpID,
		requireUserVerification: true
	});
	if (!v.verified) return null;
	const { credential } = v.registrationInfo;

	return db.transaction((tx) => {
		const usuarioId =
			inv.usuarioId ??
			tx.insert(usuarios).values({ nombre: inv.nombre }).returning({ id: usuarios.id }).get().id;
		tx.insert(passkeys)
			.values({
				id: credential.id,
				usuarioId,
				clavePublica: Buffer.from(credential.publicKey),
				contador: credential.counter,
				transportes: JSON.stringify(credential.transports ?? []),
				dispositivo: dispositivo.slice(0, 80)
			})
			.run();
		tx.update(invitaciones)
			.set({ usadoEn: Date.now(), usuarioId })
			.where(eq(invitaciones.codigoHash, inv.codigoHash))
			.run();
		tx.insert(registro)
			.values({ usuarioId, accion: 'alta_passkey', entidad: 'passkey', entidadId: credential.id })
			.run();
		return usuarioId;
	});
}

export async function opcionesEntrada(url: URL, cookies: Cookies) {
	const { rpID } = relyingParty(url);
	const opciones = await generateAuthenticationOptions({ rpID, userVerification: 'required' });
	guardarReto(cookies, opciones.challenge);
	return opciones;
}

export async function verificarEntrada(url: URL, cookies: Cookies, respuesta: AuthenticationResponseJSON) {
	const reto = sacarReto(cookies);
	if (!reto) return null;
	const pk = db.select().from(passkeys).where(eq(passkeys.id, respuesta.id)).get();
	if (!pk) return null;
	const { origin, rpID } = relyingParty(url);
	const v = await verifyAuthenticationResponse({
		response: respuesta,
		expectedChallenge: reto,
		expectedOrigin: origin,
		expectedRPID: rpID,
		requireUserVerification: true,
		credential: {
			id: pk.id,
			publicKey: new Uint8Array(pk.clavePublica),
			counter: pk.contador,
			transports: JSON.parse(pk.transportes ?? '[]')
		}
	});
	if (!v.verified) return null;
	db.update(passkeys)
		.set({ contador: v.authenticationInfo.newCounter, usadoEn: Date.now() })
		.where(eq(passkeys.id, pk.id))
		.run();
	return pk.usuarioId;
}
