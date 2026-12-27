const fs = require('node:fs');
const assert = require('node:assert/strict');
assert.equal(fs.readFileSync('Yawar_Resume.pdf').subarray(0,5).toString(), '%PDF-');
const html = fs.readFileSync('index.html','utf8');
const data = JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
assert.equal(data.mainEntity.url,'https://yawar.is-a.dev/');
assert.equal(data.hasPart.length,4);
assert(html.includes('href="Yawar_Resume.pdf"'));
for (const file of ['og-image.png','sitemap.xml','robots.txt']) assert(fs.existsSync(file));

for (const [, file] of html.matchAll(/(?:src|href)="([^"#?/:]+\.(?:css|js|svg|png|pdf))/g)) {
  assert(fs.existsSync(file), 'Missing file ' + file);
}
const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1]);
assert.equal(new Set(ids).size, ids.length);
for (const [, target] of html.matchAll(/(?:href="#|data-details="|aria-controls=")([^"]+)"/g)) {
  assert(ids.includes(target), 'Missing target ' + target);
}
assert.equal(html.match(/class="card-face"/g).length, data.hasPart.length);
assert.equal(html.match(/<dialog /g).length, data.hasPart.length);
for (const project of data.hasPart) assert(html.includes('href="' + project.url + '"'));

for (const key of ['themeToggle', 'core', 'coreHelp', 'spinCore', 'resetCore', 'particles']) {
  assert(ids.includes(key), 'Missing interactive control ' + key);
}
assert(html.includes('prefers-color-scheme: dark'));
assert(html.includes('aria-describedby="coreHelp"'));
