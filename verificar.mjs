import { access, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const html = await readFile('public/index.html','utf8');
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (!match[1].includes('://')) await access('public/'+match[1]);
}
for (const name of ['app','motor','viajes','aprendizaje','datos','construccion']) {
  execFileSync(process.execPath,['--check',`public/${name}.js`]);
}
console.log('Archivos enlazados y sintaxis de los seis módulos: correctos.');
