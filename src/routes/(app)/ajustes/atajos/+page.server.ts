export function load({ url }) {
	return { origen: process.env.ORIGIN ?? url.origin };
}
