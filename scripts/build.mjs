import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const output = 'dist';
await mkdir(output + '/vendor', { recursive: true });
await cp('assets', output + '/assets', { recursive: true });
await cp('bozo-3d.js', output + '/bozo-3d.js');
await cp('bozo-physics.js', output + '/bozo-physics.js');
const libs = [
  ['@supabase/supabase-js/dist/umd/supabase.js', 'supabase-2.120.1.js', '@supabase/supabase-js/LICENSE'],
  ['three/build/three.min.js', 'three-0.128.0.js', 'three/LICENSE'],
  ['@dimforge/rapier3d-compat/rapier.es.js', 'rapier-0.17.3.js', 'licenses/rapier-APACHE-2.0.txt'],
  ['cannon-es/dist/cannon-es.js', 'cannon-0.20.0.js', 'cannon-es/LICENSE']
];
let html = await readFile('index.html', 'utf8');
for (const [source, name, license] of libs) {
  const data = await readFile('node_modules/' + source);
  await writeFile(output + '/vendor/' + name, data);
  await cp(license.startsWith('licenses/') ? license : 'node_modules/' + license, output + '/vendor/' + name + '.LICENSE');
  const digest = 'sha384-' + createHash('sha384').update(data).digest('base64');
  html = html.replace('integrity="BUILD_' + name + '"', 'integrity="' + digest + '"');
}
const gameDigest = createHash('sha384').update(await readFile(output + '/bozo-3d.js')).digest('base64');
html = html.replace('integrity="BUILD_bozo-3d.js"', 'integrity="sha384-' + gameDigest + '"');
if (html.includes('integrity="BUILD_')) throw new Error('Missing library integrity hash');
await writeFile(output + '/index.html', html);

