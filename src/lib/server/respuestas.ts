// Los atajos muestran el texto tal cual, así que respondemos en texto plano
export const texto = (cuerpo: string, status = 200) =>
	new Response(cuerpo, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

export async function leerCuerpo(request: Request): Promise<Record<string, unknown>> {
	const tipo = request.headers.get('content-type') ?? '';
	try {
		if (tipo.includes('application/json')) return (await request.json()) ?? {};
		if (tipo.includes('form')) return Object.fromEntries(await request.formData());
		const t = await request.text();
		return t ? JSON.parse(t) : {};
	} catch {
		return {};
	}
}
