<script lang="ts">
	import { euros } from '$lib/formato';

	let { data } = $props();

	const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
	const CADA: Record<number, string> = { 1: 'Mensual', 2: 'Bimestral', 3: 'Trimestral', 6: 'Semestral', 12: 'Anual' };
	const dia = (f: string) => Number(f.slice(8, 10));
	const mes = (f: string) => MESES.at(Number(f.slice(5, 7)) - 1);
	const atrasado = (f: string) => f < data.hoy;
	const alMes = (f: { importe: number; cadaMeses: number }) => Math.round(Math.abs(f.importe) / f.cadaMeses);
</script>

<svelte:head><title>Hogar · Nido</title></svelte:head>

<header class="cabecera">
	<h1>Hogar</h1>
	<a href="/hogar/fijos/nuevo" class="mas" aria-label="Añadir gasto fijo">
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
	</a>
</header>

<section>
	<div class="etiqueta">Gastos fijos comunes</div>
	<div class="linea">
		<span class="cifra">{euros(data.totalMes)}</span><span class="muted">al mes</span>
	</div>
	{#if data.reservaMes}
		<div class="t2">Incluye {euros(data.reservaMes)} al mes de reserva para los gastos anuales</div>
	{/if}
</section>

{#if data.proximos.length}
	<section>
		<h2>Próximos 30 días</h2>
		{#each data.proximos as f (f.id)}
			<a class="fila" href="/hogar/fijos/{f.id}">
				<div class="fecha"><div class="dd num">{dia(f.proximo)}</div><div class="mm">{mes(f.proximo)}</div></div>
				<div class="cuerpo">
					<div class="t1">{f.nombre}</div>
					<div class="t2" class:retraso={atrasado(f.proximo)}>
						{atrasado(f.proximo) ? 'Aún no ha llegado el cargo' : `${CADA[f.cadaMeses]}${f.modoImporte === 'media' ? ' · importe por media' : ''}`}
					</div>
				</div>
				<div class="imp">{f.modoImporte === 'media' ? '≈ ' : ''}{euros(Math.abs(f.importe))}</div>
			</a>
		{/each}
	</section>
{/if}

<section>
	<h2>Todos</h2>
	{#each data.fijos as f (f.id)}
		<a class="fila" href="/hogar/fijos/{f.id}">
			<div class="cuerpo">
				<div class="t1">{f.nombre}</div>
				<div class="t2">
					{CADA[f.cadaMeses]} · día {f.dia} · {f.cuenta ?? 'sin cuenta'}{f.ambito === 'privado' ? ' · privado' : ''}{f.clase === 'suscripcion' ? ' · suscripción' : ''}
				</div>
			</div>
			<div class="imp">
				{euros(Math.abs(f.importe))}
				{#if f.cadaMeses > 1}<div class="t2">{euros(alMes(f))} al mes</div>{/if}
			</div>
		</a>
	{:else}
		<p class="vacio">Todavía no hay gastos fijos. Empieza por los típicos de la casa:</p>
	{/each}
</section>

{#if data.tipicos.length}
	<section class="caja">
		<strong>Típicos de una casa recién estrenada</strong>
		<p class="t2" style="margin: 4px 0 12px">Toca uno para darlo de alta con lo básico ya puesto.</p>
		<div class="chips">
			{#each data.tipicos as t (t.clave)}<a class="chip enlace" href="/hogar/fijos/nuevo?tipo={t.clave}">{t.nombre}</a>{/each}
		</div>
	</section>
{/if}

<style>
	section { display: flex; flex-direction: column; }
	h2 { margin-bottom: 4px; }
	.mas { width: 44px; height: 44px; border-radius: 22px; background: var(--ink); color: var(--bg); display: flex; align-items: center; justify-content: center; }
	.linea { display: flex; align-items: baseline; gap: 8px; margin-top: 6px; }
	.fecha { width: 44px; flex: none; text-align: center; }
	.dd { font-size: 18px; font-weight: 600; line-height: 1.1; }
	.mm { font-size: 12px; color: var(--muted); margin-top: 2px; }
	.retraso { color: var(--warn); }
	.enlace { display: inline-flex; align-items: center; }
</style>
