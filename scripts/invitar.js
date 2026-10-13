// Crea un enlace de alta de un solo uso (caduca en 48 horas).
// En el servidor:  docker compose exec nido node scripts/invitar.js "Nombre"
// Otro dispositivo para alguien que ya existe:  node scripts/invitar.js --usuario 1
import Database from 'better-sqlite3';
import { createHash, randomBytes } from 'node:crypto';

const args = process.argv.slice(2);
const db = new Database(process.env.DATABASE_PATH ?? './data/nido.db');
const origen = process.env.ORIGIN ?? 'http://localhost:5180';

let nombre = args[0];
let usuarioId = null;
if (args[0] === '--usuario') {
	usuarioId = Number(args[1]);
	const u = db.prepare('select nombre from usuarios where id = ?').get(usuarioId);
	if (!u) {
		console.error(`No existe ninguna persona con id ${usuarioId}.`);
		process.exit(1);
	}
	nombre = u.nombre;
}
if (!nombre) {
	console.error('Uso: node scripts/invitar.js "Nombre"   o   node scripts/invitar.js --usuario <id>');
	process.exit(1);
}

const codigo = randomBytes(24).toString('base64url');
const hash = createHash('sha256').update(codigo).digest('hex');
db.prepare('insert into invitaciones (codigo_hash, nombre, usuario_id, caduca) values (?, ?, ?, ?)').run(
	hash,
	nombre,
	usuarioId,
	Date.now() + 48 * 3600 * 1000
);
console.log(`Enlace para ${nombre} (caduca en 48 horas):\n${origen}/alta/${codigo}`);
