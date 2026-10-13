<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>Nido</title></svelte:head>

<header>
	<div class="etiqueta">Gasto común · este mes</div>
	<div class="cifra" style="margin-top: 6px">0,00 €</div>
</header>

<section class="estado">
	<h2>La base está lista</h2>
	<p class="muted">
		Base de datos con {data.nCategorias} categorías y {data.nUsuarios} personas dadas de alta. Lo siguiente es la
		entrada con Face ID y los movimientos.
	</p>
</section>

<style>
	.estado {
		padding: 16px;
		border-radius: 18px;
		background: var(--surface);
	}
	.estado p { margin: 8px 0 0; line-height: 1.45; }
</style>
