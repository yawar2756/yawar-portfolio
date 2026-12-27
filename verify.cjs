const fs = require('node:fs');
const assert = require('node:assert/strict');
assert.equal(fs.readFileSync('Yawar_Resume.pdf').subarray(0,5).toString(), '%PDF-');
const html = fs.readFileSync('index.html','utf8');
const data = JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
assert.equal(data.mainEntity.url,'https://yawar.is-a.dev/');
assert.equal(data.hasPart.length,4);
assert(html.includes('href="Yawar_Resume.pdf"'));
for (const file of ['og-image.png','sitemap.xml','robots.txt']) assert(fs.existsSync(file));
