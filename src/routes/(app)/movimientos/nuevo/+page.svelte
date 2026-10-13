<script lang="ts">
	import { enhance } from '$app/forms';
	import SelectorCategoria from '$lib/components/SelectorCategoria.svelte';
	import { euros } from '$lib/formato';

	let { data, form } = $props();

	let centimos = $state('0');
	let ingreso = $state(false);
	let ambito = $state<'comun' | 'privado'>('comun');
	let categoriaId = $state<number | null>(null);
	// svelte-ignore state_referenced_locally
	let cuentaId = $state<number | null>(data.porDefecto.comun);
	// svelte-ignore state_referenced_locally
	let fecha = $state(data.hoy);
	let comercio = $state('');
	let enviando = $state(false);

	const importe = $derived(euros(Number(centimos)));
	const cuenta = $derived(data.cuentas.find((c) => c.id === cuentaId));

	function elegirAmbito(a: 'comun' | 'privado') {
		ambito = a;
		cuentaId = data.porDefecto[a];
	}
	function tecla(k: string) {
		if (k === 'borrar') centimos = centimos.slice(0, -1) || '0';
		else if (centimos.length < 8) centimos = (centimos === '0' ? '' : centimos) + k;
		centimos = centimos.replace(/^0+(?=\d)/, '');
	}
	const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'borrar'];
</script>

<svelte:head><title>Nuevo gasto · Nido</title></svelte:head>

<form
	method="POST"
	use:enhance={() => {
		enviando = true;
		return async ({ update }) => {
			await update();
			enviando = false;
		};
	}}
>
	<input type="hidden" name="centimos" value={centimos} />
	<input type="hidden" name="ingreso" value={ingreso ? '1' : '0'} />
	<input type="hidden" name="ambito" value={ambito} />
	<input type="hidden" name="cuentaId" value={cuentaId ?? ''} />

	<header class="cabecera">
		<a href="/movimientos">Cancelar</a>
		<button type="button" class="tipo" onclick={() => (ingreso = !ingreso)}>{ingreso ? 'Ingreso' : 'Gasto'} ⇄</button>
	</header>

	<div class="importe num" aria-live="polite">{ingreso ? '+' : ''}{importe}</div>

	<div class="seg" role="group" aria-label="Común o privado">
		<button type="button" class:on={ambito === 'comun'} aria-pressed={ambito === 'comun'} onclick={() => elegirAmbito('comun')}>Común</button>
		<button type="button" class:on={ambito === 'privado'} aria-pressed={ambito === 'privado'} onclick={() => elegirAmbito('privado')}>Privado</button>
	</div>

	<div class="campo">
		<label for="cuenta">Cuenta</label>
		<select id="cuenta" bind:value={cuentaId}>
			{#each data.cuentas as c (c.id)}<option value={c.id}>{c.nombre} · {c.banco}</option>{/each}
		</select>
		{#if cuenta && !cuenta.comun && ambito === 'comun'}
			<span class="t2">Lo pagas tú y es común: el bote te lo devuelve.</span>
		{/if}
	</div>

	<SelectorCategoria grupos={data.grupos} rapidas={data.rapidas} bind:valor={categoriaId} clase={ingreso ? 'ingreso' : 'gasto'} />

	<div class="dos">
		<div class="campo">
			<label for="comercio">Concepto</label>
			<input id="comercio" name="comercio" bind:value={comercio} placeholder="Opcional" autocomplete="off" />
		</div>
		<div class="campo">
			<label for="fecha">Fecha</label>
			<input id="fecha" name="fecha" type="date" bind:value={fecha} />
		</div>
	</div>

	<div class="teclado">
		{#each TECLAS as k (k)}
			<button type="button" class="tecla num" aria-label={k === 'borrar' ? 'Borrar' : k} onclick={() => tecla(k)}>
				{#if k === 'borrar'}
					<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" /><path d="M17 9l-6 6M11 9l6 6" /></svg>
				{:else}{k}{/if}
			</button>
		{/each}
	</div>

	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="btn grande" disabled={enviando || centimos === '0' || categoriaId === null || !cuentaId}>
		Apuntar {importe}
	</button>
</form>

<style>
	form { display: flex; flex-direction: column; gap: 16px; }
	.cabecera a { font-size: 16px; }
	.tipo { border: 0; background: var(--soft); border-radius: 16px; height: 32px; padding: 0 12px; font-size: 14px; font-weight: 500; cursor: pointer; }
	.importe { text-align: center; font-size: 52px; font-weight: 600; letter-spacing: -0.03em; padding: 8px 0; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
	.teclado { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
	.tecla { height: 52px; border: 0; border-radius: 12px; background: transparent; font-size: 24px; font-weight: 500; display: flex; align-items: center; justify-content: center; cursor: pointer; }
	.tecla:active { background: var(--soft); }
</style>
