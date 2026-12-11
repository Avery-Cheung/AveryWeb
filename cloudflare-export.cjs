/* Cloudflare Pages: production branch release; build: node cloudflare-export.cjs; output: dist. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const repository = __dirname;
const source = path.join(repository, '\u7f51\u7ad9');
const output = path.join(repository, 'dist');
const pages = [
  'CNAME', 'app.js', 'case-layout.css', 'case.js', 'content-model.js',
  'content.js', 'editable.css', 'editable.js', 'favicon.ico', 'formlab.html',
  'index.html', 'music-pool.txt', 'personal-b.css', 'personal-b.js',
  'personal-polish.css', 'plug.html', 'portfolio-settings.js',
  'project-details.js', 'robots.txt', 'site-config.js', 'sitemap.xml',
  'sketchbook.css', 'sketchbook.html', 'sketchbook.js'
];
const assetTypes = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg', '.ico',
  '.css', '.js', '.json', '.woff', '.woff2', '.ttf', '.otf'
]);
if (!fs.existsSync(path.join(source, 'index.html'))) {
  throw new Error('Website source directory is missing. Run from repository root.');
}
// Remove only this build's real, immediate output directory.
if (fs.existsSync(output)) {
  const stat = fs.lstatSync(output);
  if (stat.isSymbolicLink() || !stat.isDirectory() ||
      fs.realpathSync(output) !== path.join(fs.realpathSync(repository), 'dist')) {
    throw new Error('Refusing to replace an unexpected output path.');
  }
  fs.rmSync(output, { recursive: true });
}
fs.mkdirSync(output, { recursive: true });
let count = 0;
function copy(relative) {
  const original = path.join(source, relative);
  if (fs.lstatSync(original).isSymbolicLink()) throw new Error('Symlink excluded: ' + relative);
  const target = path.join(output, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(original, target);
  count += 1;
}
function assets(relative) {
  for (const entry of fs.readdirSync(path.join(source, relative), { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
    const next = path.join(relative, entry.name);
    if (entry.isDirectory()) assets(next);
    else if (entry.isFile() && assetTypes.has(path.extname(entry.name).toLowerCase())) copy(next);
  }
}
// Deliberately omit editors, tools, tests, plugins, source artwork and archived pages.
for (const page of pages) copy(page);
assets('assets');
console.log('Exported ' + count + ' public website files to dist.');
