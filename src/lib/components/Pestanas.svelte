<script lang="ts">
	import { page } from '$app/state';

	const pestanas = [
		{ href: '/', nombre: 'Inicio', icono: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
		{ href: '/movimientos', nombre: 'Movimientos', icono: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01' },
		{ href: '/bote', nombre: 'Bote', icono: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v9l6.4 6.4' },
		{ href: '/hogar', nombre: 'Hogar', icono: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M3 10h18M8 3v4M16 3v4' },
		{ href: '/ahorro', nombre: 'Ahorro', icono: 'M3 17l6-6 4 4 8-8M15 7h6v6' }
	];

	const activa = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
</script>

<nav aria-label="Secciones">
	{#each pestanas as p (p.href)}
		<a href={p.href} class:on={activa(p.href)} aria-current={activa(p.href) ? 'page' : undefined}>
			<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={p.icono} /></svg>
			{p.nombre}
		</a>
	{/each}
</nav>

<style>
	nav {
		position: fixed;
		inset: auto 0 0 0;
		display: flex;
		justify-content: space-around;
		padding: 8px 4px calc(8px + env(safe-area-inset-bottom, 0px));
		background: var(--bg);
		border-top: 1px solid var(--line);
		z-index: 10;
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		min-width: 64px;
		padding: 4px 0;
		font-size: 11px;
		font-weight: 500;
		color: var(--muted);
	}
	a.on { color: var(--ink); }
</style>
