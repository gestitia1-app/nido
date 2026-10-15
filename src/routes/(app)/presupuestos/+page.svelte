<script lang="ts">
	import { enhance } from '$app/forms';
	import { euros, nombreMes } from '$lib/formato';

	let { data, form } = $props();
	const aTexto = (c: number | null) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');
	const c = $derived(data.cobertura);
</script>

<svelte:head><title>Presupuestos · Nido</title></svelte:head>

<header class="cabecera"><a href="/">‹ Inicio</a></header>
<div>
	<h1>Presupuestos</h1>
	<p class="vacio" style="margin-top: 6px">
		Topes mensuales para el gasto común variable. Sin tope, Nido solo os enseña lo gastado; con tope, avisa al grupo al
		80 % y al 100 %. Cada mes empieza de cero.
	</p>
</div>

<section class="caja cobertura">
	<strong>¿Os llega con lo que aportáis?</strong>
	<div class="linea"><span>Gastos fijos comunes</span><span class="num">{euros(c.fijos)}</span></div>
	<div class="linea"><span>Topes de presupuesto</span><span class="num">{euros(c.topes)}</span></div>
	<div class="linea total"><span>Aportáis al bote</span><span class="num">{euros(c.aportado)}</span></div>
	<div class="linea" class:negativo={c.margen < 0}>
		<span>{c.margen >= 0 ? 'Margen para ahorro' : 'Os falta'}</span><span class="num">{euros(Math.abs(c.margen))}</span>
	</div>
	{#if c.sinTope}
		<span class="t2">{c.sinTope === 1 ? 'Una categoría no tiene tope todavía' : `${c.sinTope} categorías no tienen tope todavía`}: no cuentan aquí.</span>
	{/if}
</section>

<section>
	{#each data.lista as p (p.id)}
		<div class="presupuesto">
			<div class="cabecera">
				<strong>{p.nombre}</strong>
				<span class="num" class:aviso-texto={p.fraccion !== null && p.fraccion >= 0.8}>
					{euros(p.gastado)}{p.tope ? ` de ${euros(p.tope)}` : ''}
				</span>
			</div>
			{#if p.tope}
				<div class="pista"><div class="relleno" class:alto={(p.fraccion ?? 0) >= 0.8} style="width: {Math.min((p.fraccion ?? 0) * 100, 100)}%"></div></div>
			{/if}
			<div class="t2">En {nombreMes(data.anterior)}: {euros(p.anterior)}</div>
			<div class="acciones">
				<form method="POST" action="?/tope" use:enhance class="tope">
					<input type="hidden" name="id" value={p.id} />
					<label class="oculto" for="tope-{p.id}">Tope de {p.nombre}</label>
					<input id="tope-{p.id}" name="tope" inputmode="decimal" value={aTexto(p.tope)} placeholder="Sin tope" />
					<button class="btn2">Guardar</button>
				</form>
				<form method="POST" action="?/quitar" use:enhance>
					<input type="hidden" name="id" value={p.id} />
					<button class="btn2" aria-label="Quitar {p.nombre}">Quitar</button>
				</form>
			</div>
			{#if form?.donde === 'tope' && form.id === p.id && form.error}<p class="error">{form.error}</p>{/if}
		</div>
	{:else}
		<p class="vacio">No hay ninguna categoría con presupuesto.</p>
	{/each}
</section>

<form method="POST" action="?/anadir" use:enhance class="marco">
	<strong>Añadir categoría</strong>
	<div class="dos">
		<div class="campo">
			<label for="nueva">Categoría</label>
			<select id="nueva" name="categoriaId">
				<option value="">Elige…</option>
				{#each data.disponibles as g (g.id)}
					<optgroup label={g.nombre}>
						{#if g.libre}<option value={g.id}>{g.nombre} (todo)</option>{/if}
						{#each g.hijas as h (h.id)}<option value={h.id}>{h.nombre}</option>{/each}
					</optgroup>
				{/each}
			</select>
		</div>
		<div class="campo">
			<label for="nuevo-tope">Tope (opcional)</label>
			<input id="nuevo-tope" name="tope" inputmode="decimal" placeholder="Sin tope" />
		</div>
	</div>
	{#if form?.donde === 'anadir' && form.error}<p class="error">{form.error}</p>{/if}
	<button class="btn">Añadir</button>
</form>

<style>
	h1 { margin-top: -8px; }
	section { display: flex; flex-direction: column; gap: 4px; }
	.cobertura { display: flex; flex-direction: column; gap: 8px; }
	.linea { display: flex; justify-content: space-between; font-size: 15px; }
	.linea.total { border-top: 1px solid var(--line); padding-top: 8px; font-weight: 600; }
	.negativo { color: var(--warn); font-weight: 600; }
	.presupuesto { display: flex; flex-direction: column; gap: 8px; padding: 14px 0; border-bottom: 1px solid var(--line); }
	.pista { height: 6px; border-radius: 3px; background: var(--line); }
	.relleno { height: 6px; border-radius: 3px; background: var(--ink); }
	.relleno.alto { background: var(--warn); }
	.aviso-texto { color: var(--warn); font-weight: 600; }
	.acciones { display: flex; gap: 8px; align-items: center; }
	.tope { display: flex; gap: 8px; flex: 1; }
	.tope input { flex: 1; min-width: 0; height: 40px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); font-size: 16px; }
	.acciones form { margin: 0; }
	.dos { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 12px; }
	.oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
