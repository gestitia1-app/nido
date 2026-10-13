<script lang="ts">
	import { enhance } from '$app/forms';
	import SelectorCategoria from '$lib/components/SelectorCategoria.svelte';

	let { data, form } = $props();
	const m = $derived(data.m);

	// svelte-ignore state_referenced_locally
	let ambito = $state<'comun' | 'privado'>(data.m.ambito);
	// svelte-ignore state_referenced_locally
	let categoriaId = $state<number | null>(data.m.categoriaId);
	// svelte-ignore state_referenced_locally
	let cuentaId = $state<number>(data.m.cuentaId);
	const cuentaComun = $derived(data.cuentas.find((c) => c.id === cuentaId)?.titularId === null);
	let confirmarBorrado = $state(false);

	const ORIGEN: Record<string, string> = { applepay: 'Apple Pay', extracto: 'extracto del banco', fijo: 'gasto fijo', atajo: 'atajo', telegram: 'Telegram', manual: 'a mano' };
</script>

<svelte:head><title>{m.comercio ?? 'Movimiento'} · Nido</title></svelte:head>

<header class="cabecera">
	<a href="/movimientos">‹ Movimientos</a>
	<span class="t2">Entró por {ORIGEN[m.origen]}{m.pagador ? ` · lo pagó ${m.pagador}` : ''}</span>
</header>

<form method="POST" action="?/guardar" use:enhance class="formulario">
	<input type="hidden" name="ambito" value={cuentaComun ? 'comun' : ambito} />
	<input type="hidden" name="ingreso" value={m.importe > 0 ? '1' : '0'} />

	<div class="campo">
		<label for="importe">Importe (€)</label>
		<input id="importe" name="importe" inputmode="decimal" value={(Math.abs(m.importe) / 100).toFixed(2).replace('.', ',')} required />
	</div>
	<div class="dos">
		<div class="campo">
			<label for="comercio">Concepto</label>
			<input id="comercio" name="comercio" value={m.comercio ?? ''} />
		</div>
		<div class="campo">
			<label for="fecha">Fecha</label>
			<input id="fecha" name="fecha" type="date" value={m.fecha} />
		</div>
	</div>
	<div class="campo">
		<label for="cuenta">Cuenta</label>
		<select id="cuenta" name="cuentaId" bind:value={cuentaId}>
			{#each data.cuentas as c (c.id)}<option value={c.id}>{c.nombre} · {c.banco}</option>{/each}
		</select>
	</div>
	{#if !cuentaComun}
		<div class="seg" role="group" aria-label="Común o privado">
			<button type="button" class:on={ambito === 'comun'} aria-pressed={ambito === 'comun'} onclick={() => (ambito = 'comun')}>Común (adelanto)</button>
			<button type="button" class:on={ambito === 'privado'} aria-pressed={ambito === 'privado'} onclick={() => (ambito = 'privado')}>Privado</button>
		</div>
	{/if}
	<SelectorCategoria grupos={data.grupos} rapidas={data.rapidas} bind:valor={categoriaId} clase={m.importe > 0 ? 'ingreso' : 'gasto'} />
	<div class="campo">
		<label for="notas">Notas</label>
		<textarea id="notas" name="notas">{m.notas ?? ''}</textarea>
	</div>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="btn grande">Guardar</button>
</form>

<form method="POST" action="?/borrar" use:enhance class="borrar">
	{#if confirmarBorrado}
		<span class="t2">¿Seguro? Queda en el registro de cambios.</span>
		<button type="button" class="btn2" onclick={() => (confirmarBorrado = false)}>No</button>
		<button class="btn2 peligro">Sí, borrar</button>
	{:else}
		<button type="button" class="btn2 peligro" onclick={() => (confirmarBorrado = true)}>Borrar movimiento</button>
	{/if}
</form>

<style>
	.formulario { display: flex; flex-direction: column; gap: 16px; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
	.borrar { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; }
	.peligro { color: var(--warn); }
</style>
