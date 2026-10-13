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

	let copiada = $state(false);
	async function copiar(t: string) {
		try {
			await navigator.clipboard.writeText(t);
			copiada = true;
		} catch {
			copiada = false;
		}
	}
	const cuando = (ms: number | null) =>
		ms ? `Usada el ${new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}` : 'Sin usar todavía';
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
			<a class="cuerpo" href="/ajustes/cuentas/{c.id}">
				<div class="t1">{c.nombre}</div>
				<div class="t2">{c.banco} · {TIPOS[c.tipo]} · {nombreDe(c.titularId)}</div>
			</a>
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
				<label for="c-saldo">Saldo de hoy (opcional)</label>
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

<section>
	<div class="cabecera"><h2>Atajos del iPhone y del Mac</h2><a href="/ajustes/atajos">Cómo se montan</a></div>
	<p class="vacio" style="margin-top: 6px">
		Cada dispositivo usa su propia clave. Si pierdes el móvil, quita su clave y deja de funcionar.
	</p>
	{#each data.claves as k (k.id)}
		<div class="fila">
			<div class="av">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M17 6l3 3" /></svg>
			</div>
			<div class="cuerpo">
				<div class="t1">{k.nombre}</div>
				<div class="t2">{cuando(k.usadoEn)}</div>
			</div>
			<form method="POST" action="?/anularClave" use:enhance>
				<input type="hidden" name="id" value={k.id} />
				<button class="btn2" aria-label="Quitar la clave {k.nombre}">Quitar</button>
			</form>
		</div>
	{/each}

	{#if form?.donde === 'clave' && form.clave}
		<div class="caja nueva-clave" role="status">
			<strong>Clave para {form.nombre}</strong>
			<span class="t2">Cópiala ahora en el atajo: no se vuelve a mostrar.</span>
			<code>{form.clave}</code>
			<button type="button" class="btn peque" onclick={() => copiar(form.clave)}>{copiada ? 'Copiada' : 'Copiar clave'}</button>
		</div>
	{/if}

	<form method="POST" action="?/clave" use:enhance class="marco formulario">
		<div class="campo">
			<label for="k-nombre">Nueva clave para</label>
			<input id="k-nombre" name="nombre" placeholder="iPhone de {data.usuario.nombre}" required />
		</div>
		{#if form?.donde === 'clave' && form.error}<p class="error">{form.error}</p>{/if}
		<button class="btn">Crear clave</button>
	</form>
</section>

<section>
	<h2>Telegram</h2>
	{#if !data.telegram.activo}
		<p class="vacio" style="margin-top: 6px">El bot todavía no está configurado en el servidor.</p>
	{:else}
		<div class="fila">
			<div class="cuerpo">
				<div class="t1">Tu chat con @{data.telegram.bot}</div>
				<div class="t2">{data.telegram.conectado ? 'Conectado: te aviso de los pagos que hay que revisar' : 'Sin conectar'}</div>
			</div>
			{#if data.telegram.conectado}
				<form method="POST" action="?/telegramSalir" use:enhance><button class="btn2">Desconectar</button></form>
			{:else}
				<form method="POST" action="?/telegramYo" use:enhance><button class="btn peque">Conectar</button></form>
			{/if}
		</div>
		<div class="fila">
			<div class="cuerpo">
				<div class="t1">Grupo «Casa»</div>
				<div class="t2">{data.telegram.grupo ? 'Conectado: recibe los avisos comunes' : 'Sin conectar'}</div>
			</div>
			<form method="POST" action="?/telegramGrupo" use:enhance><button class="btn2">{data.telegram.grupo ? 'Cambiar' : 'Conectar'}</button></form>
		</div>
		{#if form?.donde === 'telegram' && form.enlace}
			<div class="caja nueva-clave" role="status">
				<strong>Abre este enlace en el móvil y pulsa «Iniciar»</strong>
				<a class="btn peque" href={form.enlace} target="_blank" rel="noopener">Abrir Telegram</a>
				<span class="t2">Caduca en 30 minutos.</span>
			</div>
		{/if}
		{#if form?.donde === 'telegram' && form.codigoGrupo}
			<div class="caja nueva-clave" role="status">
				<strong>Añade @{data.telegram.bot} al grupo «Casa» y escribe allí:</strong>
				<code>/grupo {form.codigoGrupo}</code>
				<button type="button" class="btn peque" onclick={() => copiar(`/grupo ${form.codigoGrupo}`)}>{copiada ? 'Copiado' : 'Copiar'}</button>
				<span class="t2">Caduca en 30 minutos.</span>
			</div>
		{/if}
		{#if form?.donde === 'telegram' && form.error}<p class="error">{form.error}</p>{/if}
	{/if}
</section>

<style>
	.nueva-clave { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
	.nueva-clave code { font-size: 13px; word-break: break-all; padding: 10px 12px; background: var(--bg); border-radius: 10px; user-select: all; }
	section { display: flex; flex-direction: column; }
	section h2 { margin-bottom: 4px; }
	.formulario { margin-top: 12px; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
	.cabecera form { margin: 0; }
</style>
