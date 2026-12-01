// Audyt wewnętrznych adresów w gotowym statycznym dist/. Bez połączeń sieciowych.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { SITE } from '../src/config.mjs';

const root = 'dist';
const baseURL = new URL(SITE.url('/'));
const basePath = baseURL.pathname;
const ignoredScheme = /^(?:mailto:|tel:|sms:|data:|javascript:|blob:)/i;
const attrRe = /\b(href|src|poster)\s*=\s*(["'])(.*?)\2/gi;
const folders = [root];
const htmlFiles = [];
while (folders.length) {
  const dir = folders.pop();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) folders.push(path);
    else if (entry.name.endsWith('.html')) htmlFiles.push(path);
  }
}
const missingPages = new Set();
const missingAssets = new Set();
let inspected = 0, internalRefs = 0;
for (const path of htmlFiles) {
  const relativeFile = relative(root, path).replaceAll('\\', '/');
  const pageURL = new URL(relativeFile.endsWith('index.html')
    ? relativeFile.slice(0, -'index.html'.length)
    : relativeFile, baseURL);
  const raw = readFileSync(path, 'utf8');
  // Skrypty i komentarze zawierają niekiedy tekst przypominający atrybut HTML.
  const cleaned = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  let match;
  attrRe.lastIndex = 0;
  while ((match = attrRe.exec(cleaned))) {
    const attr = match[1].toLowerCase();
    const rawURL = match[3].trim().replaceAll('&amp;', '&');
    if (!rawURL || rawURL.startsWith('#') || ignoredScheme.test(rawURL)) continue;
    let url;
    try { url = new URL(rawURL, pageURL); }
    catch { continue; }
    if (url.origin !== baseURL.origin || !url.pathname.startsWith(basePath)) continue;
    // Strony podkatalogowe działają również dla BASE_PATH.
    let pathname;
    try { pathname = decodeURIComponent(url.pathname.slice(basePath.length)); }
    catch { continue; }
    if (pathname.includes('\\') || pathname.split('/').some((part) => part === '..')) continue;
    internalRefs++;
    const file = pathname.replace(/^\/+/, '') || 'index.html';
    const target = file.endsWith('/') ? file + 'index.html' : (extname(file) ? file : file + '/index.html');
    if (existsSync(join(root, target))) continue;
    const key = relativeFile + ' → /' + pathname;
    if (attr === 'src' || attr === 'poster') missingAssets.add(key);
    else missingPages.add(key);
  }
  inspected++;
}
const output = {
  pages_inspected: inspected,
  internal_references_checked: internalRefs,
  broken_page_references: missingPages.size,
  broken_media_references: missingAssets.size,
  page_examples: [...missingPages].slice(0, 30),
  media_examples: [...missingAssets].slice(0, 30),
};
writeFileSync(join(root, 'stan-linkow.json'), JSON.stringify(output, null, 2) + '\n');
console.log('Audyt linków: ' + inspected + ' stron, ' + internalRefs + ' odnośników, '
  + missingPages.size + ' niedostępnych stron, ' + missingAssets.size + ' niedostępnych zasobów.');
// Martwe obrazki, arkusze lub skrypty kończą build błędem.
// Linki do stron raportujemy, ale nie blokujemy starszych treści bez weryfikacji.
if (missingAssets.size) {
  for (const item of [...missingAssets].slice(0, 20)) console.error('Brakujący zasób: ' + item);
  process.exitCode = 1;
}
