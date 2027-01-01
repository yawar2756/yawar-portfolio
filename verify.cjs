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
const sitemap = fs.readFileSync('sitemap.xml','utf8');
for (const project of data.hasPart) {
  const page = new URL(project.url).pathname.slice(1);
  assert(html.includes('href="' + page + '"'));
  assert(sitemap.includes('<loc>' + project.url + '</loc>'));
  const article = fs.readFileSync(page,'utf8');
  const metadata = JSON.parse(article.split('application/ld+json">')[1].split('</script>')[0]);
  assert.equal(metadata.url,project.url);
  assert.equal(metadata.headline,project.name);
  if (page === 'work-clinic.html') {
    assert.equal(metadata.about.creativeWorkStatus, 'Under development');
    assert(!metadata.about.url);
    for (const source of [article, html]) {
      assert(source.includes('Under development'));
      assert(!source.includes('clinic-directory.onrender.com'));
    }
  } else {
    assert(article.includes('href="' + metadata.about.url + '"'));
  }
  assert(article.includes('class="flow"'));
  assert(article.includes('rel="canonical" href="' + project.url + '"'));
  assert(fs.existsSync(new URL(metadata.image).pathname.slice(1)));
}
assert(fs.existsSync('inter.woff2'));
for (const dialog of html.matchAll(/<dialog [^]*?<\/dialog>/g)) {
  assert(dialog[0].includes('class="case-shot"'), 'Missing case study screenshot');
}
for (const page of [html, fs.readFileSync('work-weather.html','utf8')]) {
  for (const [,file,w,h] of page.matchAll(/src="(gpca-[^"]+\.png)" width="(\d+)" height="(\d+)"/g)) {
    const png = fs.readFileSync(file);
    assert.equal(png.readUInt32BE(16),Number(w),file);
    assert.equal(png.readUInt32BE(20),Number(h),file);
  }
  assert(page.includes('gpca-history.png') && page.includes('gpca-overview.png'));
}
assert.equal(html.match(/data-group="/g).length,17);
assert(html.includes('name="_honey"'));

for (const key of ['themeToggle', 'core', 'coreHelp', 'spinCore', 'resetCore', 'particles']) {
  assert(ids.includes(key), 'Missing interactive control ' + key);
}
assert(html.includes('prefers-color-scheme: dark'));
assert(html.includes('aria-describedby="coreHelp"'));

// A fixed HTML height cropped every responsive card even when the asset loaded.
const previewRule = fs.readFileSync('style.css','utf8').match(/\.browser img\s*\{([^}]+)\}/);
assert(previewRule && /height:\s*auto\b/.test(previewRule[1]), 'Preview images must scale with the card width');

for (const [,slug,card] of html.matchAll(/<article [^>]*data-project="([^"]+)"[^>]*>([\s\S]*?)<dialog/g)) {
  assert(card.includes('<a href="work-' + slug + '.html" data-details='), 'Missing direct case study link for ' + slug);
  assert(!card.includes(' hidden>Case study'), 'Case study must work without JavaScript');
}
