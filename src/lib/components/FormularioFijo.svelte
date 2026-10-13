<script lang="ts">
	import { enhance } from '$app/forms';
	import SelectorCategoria from './SelectorCategoria.svelte';

	type Cat = { id: number; nombre: string; clase: string };
	type Cuenta = { id: number; nombre: string; banco: string; titularId: number | null };
	type Inicial = {
		nombre?: string;
		importe?: number;
		modoImporte?: string;
		clase?: string;
		cadaMeses?: number;
		proximo?: string;
		cuentaId?: number | null;
		categoriaId?: number | null;
		ambito?: string;
		patron?: string | null;
		finOferta?: string | null;
		notas?: string | null;
	};
	let {
		inicial,
		cuentas,
		grupos,
		rapidas,
		error,
		textoBoton
	}: { inicial: Inicial; cuentas: Cuenta[]; grupos: (Cat & { hijas: Cat[] })[]; rapidas: Cat[]; error?: string; textoBoton: string } = $props();

	// svelte-ignore state_referenced_locally
	let categoriaId = $state<number | null>(inicial.categoriaId ?? null);
	// svelte-ignore state_referenced_locally
	let cuentaId = $state<number | null>(inicial.cuentaId ?? cuentas.find((c) => c.titularId === null)?.id ?? null);
	// svelte-ignore state_referenced_locally
	let ambito = $state(inicial.ambito ?? 'comun');
	const comun = $derived(cuentas.find((c) => c.id === cuentaId)?.titularId === null);
	const aTexto = (c?: number) => (c ? (Math.abs(c) / 100).toFixed(2).replace('.', ',') : '');
</script>

<form method="POST" action="?/guardar" use:enhance class="formulario">
	<input type="hidden" name="ambito" value={comun ? 'comun' : ambito} />
	<div class="campo">
		<label for="f-nombre">Nombre</label>
		<input id="f-nombre" name="nombre" value={inicial.nombre ?? ''} required />
	</div>
	<div class="dos">
		<div class="campo">
			<label for="f-importe">Importe (€)</label>
			<input id="f-importe" name="importe" inputmode="decimal" value={aTexto(inicial.importe)} placeholder="0,00" required />
		</div>
		<div class="campo">
			<label for="f-modo">El importe</label>
			<select id="f-modo" name="modoImporte" value={inicial.modoImporte ?? 'fijo'}>
				<option value="fijo">Siempre igual</option>
				<option value="media">Varía (uso la media)</option>
			</select>
		</div>
	</div>
	<div class="dos">
		<div class="campo">
			<label for="f-cada">Se cobra</label>
			<select id="f-cada" name="cadaMeses" value={String(inicial.cadaMeses ?? 1)}>
				<option value="1">Cada mes</option>
				<option value="2">Cada 2 meses</option>
				<option value="3">Cada 3 meses</option>
				<option value="6">Cada 6 meses</option>
				<option value="12">Una vez al año</option>
			</select>
		</div>
		<div class="campo">
			<label for="f-proximo">Próximo cargo</label>
			<input id="f-proximo" name="proximo" type="date" value={inicial.proximo ?? ''} required />
		</div>
	</div>
	<div class="dos">
		<div class="campo">
			<label for="f-cuenta">Cuenta</label>
			<select id="f-cuenta" name="cuentaId" bind:value={cuentaId}>
				{#each cuentas as c (c.id)}<option value={c.id}>{c.nombre} · {c.banco}</option>{/each}
			</select>
		</div>
		<div class="campo">
			<label for="f-clase">Tipo</label>
			<select id="f-clase" name="clase" value={inicial.clase ?? 'fijo'}>
				<option value="fijo">Gasto fijo</option>
				<option value="suscripcion">Suscripción</option>
			</select>
		</div>
	</div>
	{#if !comun}
		<div class="seg" role="group" aria-label="Común o privado">
			<button type="button" class:on={ambito === 'comun'} onclick={() => (ambito = 'comun')}>Común</button>
			<button type="button" class:on={ambito === 'privado'} onclick={() => (ambito = 'privado')}>Privado</button>
		</div>
	{/if}
	<div class="campo">
		<span class="lbl">Categoría</span>
		<SelectorCategoria {grupos} {rapidas} bind:valor={categoriaId} />
	</div>
	<div class="campo">
		<label for="f-patron">Texto que aparece en el cargo del banco</label>
		<input id="f-patron" name="patron" value={inicial.patron ?? ''} placeholder="Por ejemplo: iberdrola" />
		<span class="t2">Sirve para reconocer el cargo cuando llegue y marcarlo solo.</span>
	</div>
	<div class="campo">
		<label for="f-oferta">Fin de oferta o permanencia (opcional)</label>
		<input id="f-oferta" name="finOferta" type="date" value={inicial.finOferta ?? ''} />
	</div>
	{#if error}<p class="error" role="alert">{error}</p>{/if}
	<button class="btn grande">{textoBoton}</button>
</form>

<style>
	.formulario { display: flex; flex-direction: column; gap: 16px; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
</style>
