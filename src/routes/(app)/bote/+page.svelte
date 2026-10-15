<script lang="ts">
	import { enhance } from '$app/forms';
	import { diaCorto, euros, nombreMes } from '$lib/formato';

	let { data, form } = $props();

	const pct = (fraccion: number) => `${(fraccion * 100).toLocaleString('es-ES', { maximumFractionDigits: 2 })} %`;
	const aTexto = (c: number) => (c / 100).toFixed(2).replace('.', ',');
	// svelte-ignore state_referenced_locally
	let editar = $state(!data.reparto.completo);
</script>

<svelte:head><title>Bote · Nido</title></svelte:head>

<header>
	<div class="etiqueta">Bote{data.comun ? ` · ${data.comun.nombre} de ${data.comun.banco}` : ''}</div>
	<div class="cifra" style="margin-top: 6px">{data.comun ? euros(data.comun.saldo) : '—'}</div>
	<div class="t2">{data.comun ? 'Saldo según lo apuntado en Nido' : 'Da de alta la cuenta común en Ajustes'}</div>
</header>

<section class="bloque">
	<div class="cabecera">
		<h2>Reparto de {nombreMes(data.mes)}</h2>
		<button type="button" class="enlace" onclick={() => (editar = !editar)}>{editar ? 'Cerrar' : 'Cambiar'}</button>
	</div>
	{#if data.reparto.partes.length}
		<div class="barra" role="img" aria-label={data.reparto.partes.map((p) => `${p.nombre} ${pct(p.fraccion)}`).join(', ')}>
			{#each data.reparto.partes as p, i (p.id)}
				<div style="width: {p.fraccion * 100}%" class:segunda={i > 0}></div>
			{/each}
		</div>
		<div class="leyenda">
			{#each data.reparto.partes as p (p.id)}
				<span class="num">{p.nombre} · {data.reparto.modo === 'fijo' && p.fija ? `${euros(p.fija)} · ` : ''}{pct(p.fraccion)}</span>
			{/each}
		</div>
		{#if !data.reparto.completo}
			<p class="aviso">
				{data.reparto.modo === 'fijo' ? 'Falta lo que pone cada uno' : 'Faltan nóminas'}: de momento se reparte a partes iguales.
			</p>
		{:else if data.reparto.modo === 'fijo'}
			<p class="t2 nota">Cada uno pone una cantidad fija al mes. El presupuesto común es la suma.</p>
		{:else}
			<p class="t2 nota">
				En proporción a la nómina neta mensual: {data.reparto.partes.map((p) => `${p.nombre} ${euros(p.neto ?? 0)}`).join(', ')}.
				Las pagas extra no cambian el reparto.
			</p>
		{/if}
	{/if}

	{#if editar}
		<div class="marco">
			<form method="POST" action="?/modo" use:enhance class="seg" aria-label="Cómo repartís">
				<button name="modo" value="fijo" class:on={data.reparto.modo === 'fijo'} aria-pressed={data.reparto.modo === 'fijo'}>Cantidad fija</button>
				<button name="modo" value="nomina" class:on={data.reparto.modo === 'nomina'} aria-pressed={data.reparto.modo === 'nomina'}>Según nómina</button>
			</form>

			{#if data.reparto.modo === 'fijo'}
				<form method="POST" action="?/fijas" use:enhance class="formulario">
					{#each data.reparto.partes as p (p.id)}
						<input type="hidden" name="usuarioId" value={p.id} />
						<div class="campo">
							<label for="fija-{p.id}">Lo que pone {p.id === data.yo ? 'tú' : p.nombre} al mes</label>
							<input id="fija-{p.id}" name="fija-{p.id}" inputmode="decimal" value={p.fija ? aTexto(p.fija) : ''} placeholder="1.000,00" required />
						</div>
					{/each}
					{#if form?.donde === 'fijas' && form.error}<p class="error">{form.error}</p>{/if}
					<button class="btn">Guardar cantidades</button>
				</form>
			{:else}
				<form method="POST" action="?/nominas" use:enhance class="formulario">
					{#each data.reparto.partes as p (p.id)}
						<input type="hidden" name="usuarioId" value={p.id} />
						<div class="dos">
							<div class="campo">
								<label for="neto-{p.id}">Neto mensual de {p.nombre}</label>
								<input id="neto-{p.id}" name="neto-{p.id}" inputmode="decimal" value={p.neto ? aTexto(p.neto) : ''} placeholder="2.100,00" required />
							</div>
							<div class="campo">
								<label for="pagas-{p.id}">Pagas al año</label>
								<select id="pagas-{p.id}" name="pagas-{p.id}" value={String(p.pagas ?? 12)}>
									<option value="12">12</option>
									<option value="14">14</option>
								</select>
							</div>
						</div>
					{/each}
					{#if form?.donde === 'nominas' && form.error}<p class="error">{form.error}</p>{/if}
					<button class="btn">Guardar nóminas</button>
				</form>
			{/if}
			<p class="t2">Cuenta desde este mes. Los meses ya cerrados no cambian.</p>
		</div>
	{/if}
</section>

<section class="bloque">
	<div class="cabecera">
		<h2>Aportaciones</h2>
		<span class="t2 num">Presupuesto común {euros(data.presupuesto)}</span>
	</div>
	{#if data.reparto.modo === 'nomina'}
		<form method="POST" action="?/presupuesto" use:enhance class="presupuesto">
			<div class="campo">
				<label for="presupuesto">Presupuesto común de {nombreMes(data.mes)}</label>
				<input id="presupuesto" name="presupuesto" inputmode="decimal" value={aTexto(data.presupuesto)} />
			</div>
			<button class="btn2">Guardar</button>
		</form>
	{/if}
	{#if form?.donde === 'presupuesto' && form.error}<p class="error">{form.error}</p>{/if}

	{#each data.aportaciones as a (a.id)}
		<div class="fila">
			<div class="av">{a.nombre[0]}</div>
			<div class="cuerpo">
				<div class="t1">{a.id === data.yo ? 'Tú' : a.nombre}</div>
				{#if a.hecho >= a.esperado && a.esperado > 0}
					<div class="t2 ok">Hecha · {euros(a.hecho)}</div>
				{:else if a.hecho > 0}
					<div class="t2">Lleva {euros(a.hecho)} de {euros(a.esperado)}</div>
				{:else}
					<div class="t2">Pendiente</div>
				{/if}
			</div>
			<div class="imp">{euros(a.esperado)}</div>
		</div>
		{#if a.hecho < a.esperado}
			<form method="POST" action="?/aportacion" use:enhance class="registrar">
				<input type="hidden" name="usuarioId" value={a.id} />
				<div class="campo">
					<label for="ap-{a.id}">Importe</label>
					<input id="ap-{a.id}" name="importe" inputmode="decimal" value={aTexto(a.esperado - a.hecho)} />
				</div>
				<div class="campo">
					<label for="apf-{a.id}">Fecha real</label>
					<input id="apf-{a.id}" name="fecha" type="date" value={data.hoy} />
				</div>
				<button class="btn peque">Marcar hecha</button>
			</form>
		{/if}
	{/each}
	<p class="t2 nota">Si la aportación se hizo antes de dar de alta las cuentas, pon su fecha real: así no se suma otra vez al saldo.</p>
	{#if form?.donde === 'aportacion' && form.error}<p class="error">{form.error}</p>{/if}
</section>

<section class="bloque">
	<h2>Adelantos</h2>
	<p class="t2 nota">Gastos comunes pagados con dinero de cada uno. El bote os los devuelve.</p>
	{#each data.adelantos as p (p.id)}
		<div class="persona">
			<div class="cabecera">
				{#if p.deuda > 0}
					<strong>{p.id === data.yo ? 'A ti' : `A ${p.nombre}`} el bote le debe <span class="num">{euros(p.deuda)}</span></strong>
				{:else}
					<strong>{p.id === data.yo ? 'A ti' : `A ${p.nombre}`} el bote no le debe nada</strong>
				{/if}
				{#if p.deuda > 0}
					<form method="POST" action="?/saldar" use:enhance>
						<input type="hidden" name="usuarioId" value={p.id} />
						<button class="btn2">Ya está devuelto</button>
					</form>
				{/if}
			</div>
			{#each p.lista as m (m.id)}
				<a class="fila" href="/movimientos/{m.id}">
					<div class="cuerpo"><div class="t1">{m.comercio ?? 'Gasto común'}</div><div class="t2">{diaCorto(m.fecha)} · {m.cuenta}</div></div>
					<div class="imp">{euros(-m.importe)}</div>
				</a>
			{/each}
		</div>
	{/each}
	{#if form?.donde === 'saldar' && form.error}<p class="error">{form.error}</p>{/if}
</section>

<style>
	.bloque { display: flex; flex-direction: column; gap: 10px; }
	.enlace { border: 0; background: none; font-size: 14px; font-weight: 500; color: var(--muted); cursor: pointer; padding: 0; }
	.barra { display: flex; height: 10px; border-radius: 5px; overflow: hidden; gap: 3px; }
	.barra div { background: var(--ink); }
	.barra .segunda { background: var(--muted); opacity: 0.55; }
	.leyenda { display: flex; justify-content: space-between; font-size: 15px; font-weight: 500; }
	.nota { line-height: 1.45; margin: 0; }
	.dos { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 12px; }
	.formulario { display: flex; flex-direction: column; gap: 12px; }
	.presupuesto { display: flex; align-items: flex-end; gap: 8px; }
	.presupuesto .campo { flex: 1; }
	.registrar { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) auto; gap: 8px; align-items: end; padding-bottom: 8px; }
	.registrar input { height: 40px; }
	.ok { color: var(--pos); }
	.persona { display: flex; flex-direction: column; padding-top: 6px; }
	.persona .cabecera { padding: 6px 0; }
	.persona form { margin: 0; }
</style>
