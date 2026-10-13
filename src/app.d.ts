// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			usuario: { id: number; nombre: string } | null;
		}
	}
}

export {};
