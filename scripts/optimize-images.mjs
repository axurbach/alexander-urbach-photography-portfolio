import sharp from "sharp";
import { readdir, stat, rename } from "node:fs/promises";
import { join } from "node:path";

const MAX = 1800;
const LIMIT = 400 * 1024;

async function* walk(dir) {
	for (const e of await readdir(dir, { withFileTypes: true })) {
		const p = join(dir, e.name);
		if (e.isDirectory()) yield* walk(p);
		else yield p;
	}
}

for await (const file of walk("images")) {
	if (!/\.jpe?g$/i.test(file)) continue;
	const { size } = await stat(file);
	const { width, height } = await sharp(file).metadata();
	if (size <= LIMIT && Math.max(width, height) <= MAX) continue;
	const tmp = file + ".tmp";
	await sharp(file)
		.rotate()
		.resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true })
		.jpeg({ quality: 80, mozjpeg: true })
		.toFile(tmp);
	await rename(tmp, file);
	console.log("optimized", file);
}
