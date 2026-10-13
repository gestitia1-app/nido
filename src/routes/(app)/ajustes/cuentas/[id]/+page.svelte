<script lang="ts">
	import { enhance } from '$app/forms';
	import { euros } from '$lib/formato';

	let { data, form } = $props();
	const c = $derived(data.c);
	const aTexto = (x: number) => (x / 100).toFixed(2).replace('.', ',');
</script>

<svelte:head><title>{c.nombre} · Nido</title></svelte:head>

<header class="cabecera"><a href="/ajustes">‹ Ajustes</a></header>
<div>
	<h1>{c.nombre}</h1>
	<div class="t2">Saldo según Nido: {euros(data.saldo)}</div>
</div>

<form method="POST" use:enhance class="formulario">
	<div class="dos">
		<div class="campo">
			<label for="nombre">Nombre</label>
			<input id="nombre" name="nombre" value={c.nombre} required />
		</div>
		<div class="campo">
			<label for="banco">Banco</label>
			<input id="banco" name="banco" value={c.banco} required />
		</div>
	</div>
	<div class="campo">
		<label for="titular">De quién es</label>
		<select id="titular" name="titular" value={c.titularId === null ? 'comun' : String(c.titularId)}>
			<option value="comun">Común (el bote)</option>
			{#each data.usuarios as u (u.id)}<option value={String(u.id)}>{u.nombre}</option>{/each}
		</select>
	</div>
	<div class="dos">
		<div class="campo">
			<label for="saldo">Saldo en el banco</label>
			<input id="saldo" name="saldo" inputmode="decimal" value={aTexto(c.saldoInicial)} />
		</div>
		<div class="campo">
			<label for="fecha">A fecha de</label>
			<input id="fecha" name="fecha" type="date" value={c.fechaSaldoInicial ?? ''} required />
		</div>
	</div>
	<p class="t2">
		Es el saldo que tenía la cuenta al empezar ese día. Lo apuntado con una fecha anterior ya está dentro y no lo cambia.
	</p>
	{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
	<button class="btn grande">Guardar</button>
</form>

<style>
	h1 { margin-bottom: 4px; }
	.formulario { display: flex; flex-direction: column; gap: 16px; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
</style>
