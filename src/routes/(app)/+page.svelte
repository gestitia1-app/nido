<script lang="ts">
	import { diaCorto, euros, nombreMes } from '$lib/formato';

	let { data } = $props();
</script>

<svelte:head><title>Nido</title></svelte:head>

<header class="arriba">
	<div>
		<div class="etiqueta">Gasto común · {nombreMes(data.mes)}</div>
		<div class="cifra" style="margin-top: 6px">{euros(data.gastoComun)}</div>
	</div>
	<div class="botones">
		<a href="/ajustes" class="redondo claro" aria-label="Ajustes">
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
		</a>
		<a href="/movimientos/nuevo" class="redondo" aria-label="Añadir gasto">
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
		</a>
	</div>
</header>

{#if data.nCuentas === 0}
	<a class="caja aviso-inicio" href="/ajustes">
		<strong>Empieza por Ajustes</strong>
		<span class="t2">Da de alta la cuenta común, vuestras cuentas y las tarjetas que tenéis en Cartera.</span>
	</a>
{/if}

{#if data.pendientes}
	<a class="caja pendientes" href="/movimientos">
		<div class="contador">{data.pendientes}</div>
		<div class="cuerpo">
			<div class="t1">{data.pendientes === 1 ? '1 movimiento por revisar' : `${data.pendientes} movimientos por revisar`}</div>
			{#if data.pendientesNombres.length}<div class="t2">{data.pendientesNombres.join(', ')}</div>{/if}
		</div>
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="muted"><path d="M9 6l6 6-6 6" /></svg>
	</a>
{/if}

{#if data.proximos.length}
	<section>
		<div class="cabecera"><h2>Próximos cargos</h2><a href="/hogar">Ver todo</a></div>
		{#each data.proximos as f (f.id)}
			<div class="fila">
				<div class="av">{f.nombre[0]}</div>
				<div class="cuerpo"><div class="t1">{f.nombre}</div><div class="t2">{f.cuenta ?? ''} · {diaCorto(f.proximo)}</div></div>
				<div class="imp">{f.media ? '≈ ' : ''}{euros(Math.abs(f.importe))}</div>
			</div>
		{/each}
	</section>
{/if}

<section class="presupuestos">
	<div class="cabecera"><h2>Presupuestos</h2><a href="/presupuestos">Ajustar</a></div>
	{#each data.presupuestos as p (p.id)}
		<div class="presupuesto">
			<div class="cabecera">
				<span class="nombre">{p.nombre}</span>
				<span class="num cifra-p" class:alto={p.fraccion !== null && p.fraccion >= 0.8}>
					{euros(p.gastado)}{p.tope ? ` de ${euros(p.tope)}` : ''}{p.fraccion !== null && p.fraccion >= 0.8 ? ` · ${Math.round(p.fraccion * 100)} %` : ''}
				</span>
			</div>
			{#if p.tope}
				<div class="pista"><div class="relleno" class:alto={(p.fraccion ?? 0) >= 0.8} style="width: {Math.min((p.fraccion ?? 0) * 100, 100)}%"></div></div>
			{/if}
		</div>
	{:else}
		<p class="vacio">Elegid qué categorías queréis vigilar en <a href="/presupuestos" style="text-decoration: underline">Presupuestos</a>.</p>
	{/each}
</section>

<style>
	section { display: flex; flex-direction: column; }
	.presupuestos { gap: 4px; }
	.presupuesto { display: flex; flex-direction: column; gap: 8px; padding: 10px 0; }
	.nombre { font-size: 15px; font-weight: 500; color: var(--ink); }
	.cifra-p { font-size: 14px; color: var(--muted); }
	.cifra-p.alto { color: var(--warn); font-weight: 600; }
	.pista { height: 6px; border-radius: 3px; background: var(--line); }
	.relleno { height: 6px; border-radius: 3px; background: var(--ink); }
	.relleno.alto { background: var(--warn); }
	.arriba { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
	.botones { display: flex; gap: 8px; }
	.redondo { width: 44px; height: 44px; border-radius: 22px; background: var(--ink); color: var(--bg); display: flex; align-items: center; justify-content: center; }
	.redondo.claro { background: var(--soft); color: var(--ink); }
	.aviso-inicio { display: flex; flex-direction: column; gap: 4px; }
	.pendientes { display: flex; align-items: center; gap: 14px; }
	.contador { width: 40px; height: 40px; border-radius: 20px; background: var(--ink); color: var(--bg); display: flex; align-items: center; justify-content: center; font-weight: 600; flex: none; }
</style>
