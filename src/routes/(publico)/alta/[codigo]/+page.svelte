<script lang="ts">
	import { page } from '$app/state';
	import { startRegistration } from '@simplewebauthn/browser';

	let { data } = $props();
	let ocupado = $state(false);
	let error = $state('');

	const dispositivo = () => {
		const ua = navigator.userAgent;
		if (/iPhone/.test(ua)) return 'iPhone';
		if (/iPad/.test(ua)) return 'iPad';
		if (/Macintosh/.test(ua)) return 'Mac';
		return 'Otro dispositivo';
	};

	async function crear() {
		ocupado = true;
		error = '';
		const base = `/alta/${page.params.codigo}`;
		try {
			const r1 = await fetch(`${base}/opciones`, { method: 'POST' });
			if (!r1.ok) throw new Error('La invitación ya no es válida. Pide un enlace nuevo.');
			const respuesta = await startRegistration({ optionsJSON: await r1.json() });
			const r2 = await fetch(`${base}/verificar`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ respuesta, dispositivo: dispositivo() })
			});
			if (!r2.ok) throw new Error((await r2.json()).error ?? 'No se ha podido crear el acceso.');
			location.href = '/';
		} catch (e) {
			error =
				e instanceof Error && e.name === 'NotAllowedError'
					? 'Has cancelado el Face ID. Vuelve a intentarlo cuando quieras.'
					: e instanceof Error
						? e.message
						: 'Algo ha fallado. Vuelve a intentarlo.';
		} finally {
			ocupado = false;
		}
	}
</script>

<svelte:head><title>Alta · Nido</title></svelte:head>

{#if data.valida}
	<h1>Hola, {data.nombre}</h1>
	<p class="muted">
		{data.otroDispositivo
			? 'Vas a añadir este dispositivo a tu acceso a Nido.'
			: 'Vas a crear tu acceso a Nido. No hay contraseña: entrarás con Face ID o Touch ID.'}
	</p>
	<p class="muted">
		Si usas el llavero de iCloud, el acceso se copia solo a tus otros dispositivos Apple.
	</p>
	<button type="button" class="principal" onclick={crear} disabled={ocupado}>
		{ocupado ? 'Creando…' : 'Crear acceso con Face ID'}
	</button>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
{:else}
	<h1>Enlace caducado</h1>
	<p class="muted">Esta invitación ya se ha usado o ha caducado. Pide un enlace nuevo.</p>
	<a class="principal enlace" href="/entrar">Ir a entrar</a>
{/if}

<style>
	p { margin: 0; line-height: 1.45; }
	.principal {
		height: 56px;
		border: 0;
		border-radius: 28px;
		background: var(--ink);
		color: var(--bg);
		font-size: 17px;
		font-weight: 600;
		margin-top: 16px;
		cursor: pointer;
	}
	.enlace { display: flex; align-items: center; justify-content: center; }
	.principal:disabled { opacity: 0.6; }
	.error { color: var(--warn); font-weight: 500; }
</style>
