<script lang="ts">
	import { startAuthentication } from '@simplewebauthn/browser';

	let { data } = $props();
	let ocupado = $state(false);
	let error = $state('');

	async function entrar() {
		ocupado = true;
		error = '';
		try {
			const opciones = await fetch('/entrar/opciones', { method: 'POST' }).then((r) => r.json());
			const respuesta = await startAuthentication({ optionsJSON: opciones });
			const r = await fetch('/entrar/verificar', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(respuesta)
			});
			if (!r.ok) throw new Error((await r.json()).error ?? 'No se ha podido comprobar tu acceso.');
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

<svelte:head><title>Entrar · Nido</title></svelte:head>

<div class="marca" aria-hidden="true">
	<svg width="56" height="56" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="currentColor" /><path d="M8 15.5 16 9l8 6.5V23a1 1 0 0 1-1 1h-4.5v-5h-5v5H9a1 1 0 0 1-1-1z" fill="var(--bg)" /></svg>
</div>
<h1>Nido</h1>
<p class="muted">El dinero de casa, entre los dos.</p>

<button type="button" class="principal" onclick={entrar} disabled={ocupado}>
	{ocupado ? 'Comprobando…' : 'Entrar con Face ID'}
</button>
{#if error}<p class="error" role="alert">{error}</p>{/if}

<p class="muted nota">¿Primera vez? Necesitas el enlace de invitación que te genera quien administra Nido.</p>

{#if data.dev}
	<a class="dev" href="/dev/entrar">Entrar como prueba (solo en local)</a>
{/if}

<style>
	.marca { color: var(--ink); margin-top: 24px; }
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
	.principal:disabled { opacity: 0.6; }
	.error { color: var(--warn); font-weight: 500; }
	.nota { font-size: 14px; }
	.dev { font-size: 14px; text-decoration: underline; color: var(--muted); }
</style>
