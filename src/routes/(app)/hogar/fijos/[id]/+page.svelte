<script lang="ts">
	import { enhance } from '$app/forms';
	import FormularioFijo from '$lib/components/FormularioFijo.svelte';

	let { data, form } = $props();
	let confirmar = $state(false);
</script>

<svelte:head><title>{data.nuevo ? 'Nuevo gasto fijo' : (data.inicial.nombre ?? 'Gasto fijo')} · Nido</title></svelte:head>

<header class="cabecera"><a href="/hogar">‹ Hogar</a></header>
<h1>{data.nuevo ? 'Nuevo gasto fijo' : data.inicial.nombre}</h1>

<FormularioFijo
	inicial={data.inicial}
	cuentas={data.cuentas}
	grupos={data.grupos}
	rapidas={data.rapidas}
	error={form?.error}
	textoBoton={data.nuevo ? 'Añadir gasto fijo' : 'Guardar'}
/>

{#if !data.nuevo}
	<form method="POST" action="?/quitar" use:enhance class="quitar">
		{#if confirmar}
			<span class="t2">Dejará de avisar y de esperar este cargo.</span>
			<button type="button" class="btn2" onclick={() => (confirmar = false)}>No</button>
			<button class="btn2 peligro">Sí, quitar</button>
		{:else}
			<button type="button" class="btn2 peligro" onclick={() => (confirmar = true)}>Quitar este gasto fijo</button>
		{/if}
	</form>
{/if}

<style>
	h1 { margin-top: -8px; }
	.quitar { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; }
	.peligro { color: var(--warn); }
</style>
