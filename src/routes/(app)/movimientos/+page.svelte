<script lang="ts">
	import Pendiente from '$lib/components/Pendiente.svelte';
	import { diaRelativo, importeVisible, inicial, nombreMes } from '$lib/formato';

	let { data, form } = $props();

	const porDia = $derived.by(() => {
		const grupos: { fecha: string; filas: typeof data.movimientos }[] = [];
		for (const m of data.movimientos) {
			const g = grupos.at(-1);
			if (g && g.fecha === m.fecha) g.filas.push(m);
			else grupos.push({ fecha: m.fecha, filas: [m] });
		}
		return grupos;
	});

	const mover = (mes: string, delta: number) => {
		const d = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + delta, 1);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
	};
</script>

<svelte:head><title>Movimientos · Nido</title></svelte:head>

<header class="cabecera">
	<h1>Movimientos</h1>
	<a href="/movimientos/nuevo" class="mas" aria-label="Añadir gasto">
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
	</a>
</header>

{#if data.pendientes.length}
	<section class="lista">
		<h2>Por revisar <span class="muted num">· {data.pendientes.length}</span></h2>
		{#each data.pendientes as m (m.id)}
			<Pendiente {m} grupos={data.grupos} rapidas={data.rapidas} error={form?.id === m.id ? form.error : undefined} />
		{/each}
	</section>
{/if}

<section>
	<div class="cabecera mes">
		<a href="?mes={mover(data.mes, -1)}" aria-label="Mes anterior">‹</a>
		<h2>{nombreMes(data.mes)} {data.mes.slice(0, 4)}</h2>
		<a href="?mes={mover(data.mes, 1)}" aria-label="Mes siguiente">›</a>
	</div>
	{#each porDia as g (g.fecha)}
		<div class="dia">{diaRelativo(g.fecha)}</div>
		{#each g.filas as m (m.id)}
			<a class="fila" href="/movimientos/{m.id}">
				<div class="av">{inicial(m.comercio ?? m.categoria)}</div>
				<div class="cuerpo">
					<div class="t1">{m.comercio ?? m.concepto ?? m.categoria ?? 'Sin concepto'}</div>
					<div class="t2">
						{m.categoria ?? 'Sin categoría'} · {m.tarjeta ?? m.cuenta}{m.ambito === 'privado' ? ' · privado' : ''}
					</div>
				</div>
				<div class="imp" class:ingreso={m.importe > 0}>{importeVisible(m.importe)}</div>
			</a>
		{/each}
	{:else}
		<p class="vacio">No hay movimientos revisados este mes. Apunta uno con el botón + o paga con Apple Pay.</p>
	{/each}
</section>

<style>
	.mas { width: 44px; height: 44px; border-radius: 22px; background: var(--ink); color: var(--bg); display: flex; align-items: center; justify-content: center; }
	.lista { display: flex; flex-direction: column; gap: 12px; }
	.mes { margin-bottom: 4px; }
	.mes a { font-size: 24px; padding: 0 12px; color: var(--ink); }
	.mes h2 { text-transform: capitalize; }
	.dia { font-size: 13px; font-weight: 600; color: var(--muted); padding-top: 14px; }
</style>
