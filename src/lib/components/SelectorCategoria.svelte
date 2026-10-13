<script lang="ts">
	type Cat = { id: number; nombre: string; clase: string };
	type Grupo = Cat & { hijas: Cat[] };

	let {
		grupos,
		rapidas,
		valor = $bindable<number | null>(null),
		clase = 'gasto',
		nombre = 'categoriaId'
	}: { grupos: Grupo[]; rapidas: Cat[]; valor?: number | null; clase?: string; nombre?: string } = $props();

	const enRapidas = $derived(rapidas.some((c) => c.id === valor));
	let verTodas = $state(false);
	const mostrarSelect = $derived(verTodas || (valor !== null && !enRapidas));
	const id = `cat-${Math.random().toString(36).slice(2, 8)}`;
</script>

<input type="hidden" name={nombre} value={valor ?? ''} />
<div class="chips" role="group" aria-label="Categoría">
	{#if clase === 'gasto'}
		{#each rapidas as c (c.id)}
			<button type="button" class="chip" class:on={valor === c.id} aria-pressed={valor === c.id} onclick={() => (valor = c.id)}>
				{c.nombre}
			</button>
		{/each}
	{/if}
	<button type="button" class="chip" class:on={mostrarSelect && !enRapidas && valor !== null} onclick={() => (verTodas = true)}>
		Otra…
	</button>
</div>
{#if mostrarSelect || clase !== 'gasto'}
	<label class="oculto" for={id}>Categoría</label>
	<select {id} class="todas" bind:value={valor}>
		<option value={null}>Elige categoría</option>
		{#each grupos.filter((g) => g.clase === clase) as g (g.id)}
			<optgroup label={g.nombre}>
				<option value={g.id}>{g.nombre} (general)</option>
				{#each g.hijas as h (h.id)}<option value={h.id}>{h.nombre}</option>{/each}
			</optgroup>
		{/each}
	</select>
{/if}

<style>
	.todas { margin-top: 10px; width: 100%; height: 46px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); font-size: 16px; }
	.oculto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
