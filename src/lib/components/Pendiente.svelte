<script lang="ts">
	import { enhance } from '$app/forms';
	import SelectorCategoria from './SelectorCategoria.svelte';
	import { diaRelativo, importeVisible, inicial } from '$lib/formato';
	import type { FilaMovimiento } from '$lib/server/movimientos';

	type Cat = { id: number; nombre: string; clase: string };
	let {
		m,
		grupos,
		rapidas,
		error
	}: { m: FilaMovimiento; grupos: (Cat & { hijas: Cat[] })[]; rapidas: Cat[]; error?: string } = $props();

	const ORIGEN: Record<string, string> = {
		applepay: 'Apple Pay',
		extracto: 'Extracto',
		fijo: 'Gasto fijo',
		atajo: 'Atajo',
		telegram: 'Telegram',
		manual: 'A mano'
	};

	// svelte-ignore state_referenced_locally
	let ambito = $state<'comun' | 'privado'>(m.ambito);
	// svelte-ignore state_referenced_locally
	let categoriaId = $state<number | null>(m.categoriaId);
	let enviando = $state(false);
</script>

<form
	method="POST"
	action="?/revisar"
	class="marco"
	aria-label="{m.comercio ?? 'Movimiento'}, {importeVisible(m.importe)}"
	use:enhance={() => {
		enviando = true;
		return async ({ update }) => {
			await update();
			enviando = false;
		};
	}}
>
	<input type="hidden" name="id" value={m.id} />
	<input type="hidden" name="ambito" value={ambito} />
	<div class="arriba">
		<div class="av">{inicial(m.comercio)}</div>
		<div class="cuerpo">
			<div class="t1">{m.comercio ?? m.concepto ?? 'Sin concepto'}</div>
			<div class="t2">
				{diaRelativo(m.fecha)}{m.hora ? `, ${m.hora}` : ''} · {ORIGEN[m.origen]} · {m.tarjeta ?? m.cuenta}
			</div>
		</div>
		<a class="imp" href="/movimientos/{m.id}">{importeVisible(m.importe)}</a>
	</div>

	{#if m.cuentaComun}
		<div class="t2">Sale de la cuenta común: es común.</div>
	{:else}
		<div class="seg" role="group" aria-label="Común o privado">
			<button type="button" class:on={ambito === 'comun'} aria-pressed={ambito === 'comun'} onclick={() => (ambito = 'comun')}>Común (adelanto)</button>
			<button type="button" class:on={ambito === 'privado'} aria-pressed={ambito === 'privado'} onclick={() => (ambito = 'privado')}>Privado</button>
		</div>
	{/if}

	<SelectorCategoria {grupos} {rapidas} bind:valor={categoriaId} clase={m.importe > 0 ? 'ingreso' : 'gasto'} />

	<div class="abajo">
		{#if m.comercio}
			<label class="recordar">
				<input type="checkbox" name="recordar" checked />
				Recordar para {m.comercio}
			</label>
		{:else}<span></span>{/if}
		<button class="btn peque" disabled={enviando || categoriaId === null}>Confirmar</button>
	</div>
	{#if error}<p class="error">{error}</p>{/if}
</form>

<style>
	.arriba { display: flex; align-items: center; gap: 14px; }
	.abajo { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
	.recordar { display: flex; align-items: center; gap: 8px; font-size: 14px; }
	.recordar input { width: 18px; height: 18px; accent-color: var(--ink); margin: 0; }
</style>
