<script lang="ts">
	let { data } = $props();
	const api = (ruta: string) => `${data.origen}/api/atajos/${ruta}`;

	let copiado = $state('');
	async function copiar(t: string) {
		try {
			await navigator.clipboard.writeText(t);
			copiado = t;
		} catch {
			copiado = '';
		}
	}
</script>

<svelte:head><title>Atajos · Nido</title></svelte:head>

{#snippet url(ruta: string)}
	<span class="url">
		<code>{api(ruta)}</code>
		<button type="button" class="btn2" onclick={() => copiar(api(ruta))}>{copiado === api(ruta) ? 'Copiada' : 'Copiar'}</button>
	</span>
{/snippet}

<header class="cabecera">
	<a href="/ajustes">‹ Ajustes</a>
</header>
<h1>Montar los atajos</h1>
<p class="vacio">
	Antes de nada, crea en Ajustes una clave para este dispositivo y cópiala. En los pasos, «la cabecera» quiere decir:
	añadir una cabecera llamada <code>Authorization</code> con el valor <code>Bearer</code>, un espacio y tu clave.
</p>

<section class="caja">
	<h2>1. Apple Pay automático</h2>
	<p class="t2">Solo en el iPhone. Se monta una vez y apunta solo cada pago con Apple Pay en tienda.</p>
	<ol>
		<li>App Atajos → <strong>Automatización</strong> → <strong>+</strong> → <strong>Cartera</strong>.</li>
		<li>Marca todas tus tarjetas, elige <strong>Ejecutar inmediatamente</strong> y pulsa Siguiente → <strong>Nuevo atajo en blanco</strong>.</li>
		<li>Añade la acción <strong>Obtener contenido de URL</strong> con esta URL: {@render url('applepay')}</li>
		<li>Despliega sus opciones: método <strong>POST</strong>, añade la cabecera y en <strong>Cuerpo de la solicitud</strong> elige <strong>JSON</strong>.</li>
		<li>
			Añade tres campos de texto y, en el valor de cada uno, elige la variable de la transacción:
			<ul>
				<li><code>importe</code> → Importe</li>
				<li><code>comercio</code> → Comercio</li>
				<li><code>tarjeta</code> → Tarjeta o pase</li>
			</ul>
		</li>
		<li>Opcional: añade <strong>Mostrar notificación</strong> con el contenido de la URL para ver qué se ha apuntado.</li>
	</ol>
</section>

<section class="caja">
	<h2>2. Añadir gasto</h2>
	<p class="t2">En el iPhone y en el Mac. Llámalo «Gasto en Nido» y podrás decir «Oye Siri, gasto en Nido».</p>
	<ol>
		<li><strong>Solicitar entrada</strong> de tipo Número, con la pregunta «¿Cuánto?».</li>
		<li><strong>Obtener contenido de URL</strong> con la cabecera: {@render url('categorias')}</li>
		<li><strong>Dividir texto</strong> por saltos de línea, y <strong>Elegir de la lista</strong> con la pregunta «¿Qué categoría?».</li>
		<li><strong>Lista</strong> con «Común» y «Privado», y otro <strong>Elegir de la lista</strong>.</li>
		<li>
			<strong>Obtener contenido de URL</strong>, método POST, con la cabecera y cuerpo JSON: {@render url('gasto')}
			<ul>
				<li><code>importe</code> → Entrada proporcionada</li>
				<li><code>categoria</code> → la categoría elegida</li>
				<li><code>ambito</code> → Común o Privado</li>
			</ul>
		</li>
		<li><strong>Mostrar resultado</strong>.</li>
	</ol>
</section>

<section class="caja">
	<h2>3. ¿Cómo vamos?</h2>
	<p class="t2">Siri te lee el gasto común del mes y lo que queda por revisar.</p>
	<ol>
		<li><strong>Obtener contenido de URL</strong> con la cabecera: {@render url('resumen')}</li>
		<li><strong>Mostrar resultado</strong>.</li>
	</ol>
</section>

<style>
	h1 { margin-top: -8px; }
	section { display: flex; flex-direction: column; gap: 8px; }
	ol { margin: 4px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; line-height: 1.45; }
	ul { margin: 6px 0 0; padding-left: 18px; }
	code { font-size: 13px; background: var(--bg); padding: 1px 6px; border-radius: 6px; word-break: break-all; }
	.url { display: flex; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
	.url code { flex: 1; min-width: 0; padding: 8px 10px; }
</style>
