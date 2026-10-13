<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();

	const nombreDe = (id: number | null) =>
		id === null ? 'Común' : (data.usuarios.find((u) => u.id === id)?.nombre ?? '—');
	const TIPOS: Record<string, string> = {
		corriente: 'Corriente',
		ahorro: 'Ahorro',
		inversion: 'Inversión',
		efectivo: 'Efectivo',
		prestamo: 'Préstamo'
	};
	const BANCOS = ['CaixaBank', 'BBVA', 'Kutxabank', 'Trade Republic', 'Efectivo'];
</script>

<svelte:head><title>Ajustes · Nido</title></svelte:head>

<header class="cabecera">
	<h1>Ajustes</h1>
	<form method="POST" action="/salir"><button class="btn2">Salir</button></form>
</header>

<section>
	<h2>Cuentas</h2>
	{#each data.cuentas as c (c.id)}
		<div class="fila">
			<div class="av">{c.banco[0]}</div>
			<div class="cuerpo">
				<div class="t1">{c.nombre}</div>
				<div class="t2">{c.banco} · {TIPOS[c.tipo]} · {nombreDe(c.titularId)}</div>
			</div>
			<form method="POST" action="?/archivarCuenta" use:enhance>
				<input type="hidden" name="id" value={c.id} />
				<button class="btn2" aria-label="Quitar {c.nombre}">Quitar</button>
			</form>
		</div>
	{:else}
		<p class="vacio">Todavía no hay cuentas. Empieza por la cuenta común: es el bote del que sale todo lo compartido.</p>
	{/each}

	<form method="POST" action="?/cuenta" use:enhance class="marco formulario">
		<div class="campo">
			<label for="c-nombre">Nombre</label>
			<input id="c-nombre" name="nombre" placeholder="Cuenta común" required />
		</div>
		<div class="dos">
			<div class="campo">
				<label for="c-banco">Banco</label>
				<input id="c-banco" name="banco" list="bancos" placeholder="CaixaBank" required />
				<datalist id="bancos">{#each BANCOS as b (b)}<option value={b}></option>{/each}</datalist>
			</div>
			<div class="campo">
				<label for="c-tipo">Tipo</label>
				<select id="c-tipo" name="tipo">
					{#each Object.entries(TIPOS) as [v, n] (v)}<option value={v}>{n}</option>{/each}
				</select>
			</div>
		</div>
		<div class="dos">
			<div class="campo">
				<label for="c-titular">De quién es</label>
				<select id="c-titular" name="titular">
					<option value="comun">Común (el bote)</option>
					{#each data.usuarios as u (u.id)}<option value={u.id}>{u.nombre}</option>{/each}
				</select>
			</div>
			<div class="campo">
				<label for="c-saldo">Saldo actual (opcional)</label>
				<input id="c-saldo" name="saldo" inputmode="decimal" placeholder="0,00" />
			</div>
		</div>
		{#if form?.donde === 'cuenta' && form.error}<p class="error">{form.error}</p>{/if}
		<button class="btn">Añadir cuenta</button>
	</form>
</section>

<section>
	<h2>Tarjetas de Cartera</h2>
	<p class="vacio" style="margin-top: 6px">
		Así Nido sabe de qué cuenta sale cada pago con Apple Pay. Pon el nombre tal cual aparece en la app Cartera.
	</p>
	{#each data.tarjetas as t (t.id)}
		<div class="fila">
			<div class="av">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /></svg>
			</div>
			<div class="cuerpo">
				<div class="t1">{t.nombreCartera}{t.ultimos4 ? ` ·· ${t.ultimos4}` : ''}</div>
				<div class="t2">{t.cuenta} · {nombreDe(t.usuarioId)}</div>
			</div>
			<form method="POST" action="?/borrarTarjeta" use:enhance>
				<input type="hidden" name="id" value={t.id} />
				<button class="btn2" aria-label="Quitar {t.nombreCartera}">Quitar</button>
			</form>
		</div>
	{/each}

	{#if data.cuentas.length}
		<form method="POST" action="?/tarjeta" use:enhance class="marco formulario">
			<div class="campo">
				<label for="t-nombre">Nombre en Cartera</label>
				<input id="t-nombre" name="nombreCartera" placeholder="BBVA Aqua" required />
			</div>
			<div class="dos">
				<div class="campo">
					<label for="t-cuenta">Cuenta</label>
					<select id="t-cuenta" name="cuentaId">
						{#each data.cuentas as c (c.id)}<option value={c.id}>{c.nombre}</option>{/each}
					</select>
				</div>
				<div class="campo">
					<label for="t-4">Últimos 4 dígitos</label>
					<input id="t-4" name="ultimos4" inputmode="numeric" maxlength="4" placeholder="1234" />
				</div>
			</div>
			<div class="campo">
				<label for="t-usuario">De quién es</label>
				<select id="t-usuario" name="usuarioId">
					{#each data.usuarios as u (u.id)}<option value={u.id}>{u.nombre}</option>{/each}
				</select>
			</div>
			{#if form?.donde === 'tarjeta' && form.error}<p class="error">{form.error}</p>{/if}
			<button class="btn">Añadir tarjeta</button>
		</form>
	{/if}
</section>

<style>
	section { display: flex; flex-direction: column; }
	section h2 { margin-bottom: 4px; }
	.formulario { margin-top: 12px; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
	.cabecera form { margin: 0; }
</style>
