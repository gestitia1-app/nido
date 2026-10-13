<script lang="ts">
	import '../app.css';
	import Pestanas from '$lib/components/Pestanas.svelte';

	let { children } = $props();
</script>

<div class="app">
	<main>
		{@render children()}
	</main>
	<Pestanas />
</div>

<style>
	.app {
		max-width: 520px;
		margin: 0 auto;
		min-height: 100dvh;
	}
	main {
		padding: calc(24px + env(safe-area-inset-top, 0px)) 20px calc(100px + env(safe-area-inset-bottom, 0px));
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
</style>
