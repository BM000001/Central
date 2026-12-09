const {interruptibleOrigin} = require('./browser-origin.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium, webkit, devices} = require('playwright');

const useWebKit = process.env.CENTRAL_BROWSER === 'webkit';
const origin = process.env.CENTRAL_URL || 'http://127.0.0.1:8151/';
const out = process.env.CENTRAL_MATRIX_OUTPUT;
const profile = {...devices['iPhone 13'], locale:'pt-BR', reducedMotion:'reduce'};
const learning = path.resolve(__dirname,'../editorial/learning');

async function json(file) {
  return JSON.parse(await fs.readFile(file,'utf8'));
}

async function open(page, base, route) {
  const url = new URL(base);
  if (route) url.hash = '/' + route;
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(hash => document.querySelector('main')?.dataset.route === hash, url.hash || '#/');
  await page.waitForFunction(() => document.querySelector('main h1') && !document.querySelector('main [aria-busy=true]'));
}

async function auditMaterial(page, base, item) {
  await open(page,base,'acervo/' + item.uid);
  const regions = page.locator('main [data-learning-model]');
  assert.equal(await regions.count(),1,'esperada uma experiência de aprendizagem');
  assert.equal(await regions.getAttribute('data-learning-model'),item.model,'modelo incorreto');
  assert.equal(await page.getByRole('heading',{name:item.title,exact:true,level:1}).count(),1,'título incorreto');
  assert.equal(await page.locator('main details, main summary').count(),0,'há conteúdo retrátil');
  const metrics = await regions.evaluate(region => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
    words: region.innerText.trim().split(/\s+/).filter(Boolean).length,
    headings: region.querySelectorAll('h2,h3,h4').length,
    images: region.querySelectorAll('img').length,
    media: region.querySelectorAll('audio,video,iframe').length,
    exercises: [...region.querySelectorAll('[data-exercise-type]')].reduce((count,element) => {
      const type = element.dataset.exerciseType;
      count[type] = (count[type] || 0) + 1;
      return count;
    },{})
  }));
  assert.ok(metrics.width <= metrics.viewport,'rolagem horizontal (' + metrics.width + ' > ' + metrics.viewport + ')');
  assert.ok(metrics.words >= 8,'experiência sem conteúdo visível');
  return metrics;
}

async function catalogAudit(page, network, items) {
  await open(page,network.url,'');
  assert.equal(await page.locator('main').getAttribute('data-screen'),'today');
  assert.equal(await page.locator('main details, main summary').count(),0);
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
  // Homologate the first item before walking the entire index.
  await auditMaterial(page,network.url,items[0]);
  const rows = items.map(({uid,model}) => ({uid,model}));
  for (const phase of ['online','offline']) {
    if (phase === 'offline') {
      network.disconnect();
      // Discard the in-memory editorial promise cache before testing local service-worker data.
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
    }
    for (const [i,item] of items.entries()) {
      const row = rows[i];
      try { row[phase] = {result:'ok', ...(await auditMaterial(page,network.url,item))}; }
      catch (err) { row[phase] = {result:'failure',reason:err.message}; }
    }
    console.log(phase + ':',rows.filter(row => row[phase].result === 'ok').length + '/' + items.length);
  }
  network.reconnect();
  return rows;
}

async function main() {
  const index = await json(path.join(learning,'index.json'));
  assert.equal(index.items.length,122,'o índice deve conservar os 122 UIDs da Central');
  assert.equal(new Set(index.items.map(item => item.uid)).size,index.items.length);
  const old = await json(path.join(learning,'../index.json'));
  assert.deepEqual(new Set(index.items.map(item => item.uid)),new Set(old.items.map(item => item.uid)));
  const browser = useWebKit ? await webkit.launch()
    : await chromium.launch({executablePath:process.env.CENTRAL_CHROMIUM,args:['--no-sandbox']});
  let network;
  try {
    network = await interruptibleOrigin(origin);
    const context = await browser.newContext(profile);
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror',error => errors.push({route:page.url().split('#').at(-1),message:error.message}));
    const rows = await catalogAudit(page,network,index.items);
    const engine = browser.browserType().name();
    const report = {engine,version:browser.version(),viewport:profile.viewport,rows,errors};
    if (out) {
      await fs.mkdir(out,{recursive:true});
      await fs.writeFile(path.join(out,'central-materiais-' + engine + '.json'),JSON.stringify(report,null,2) + '\n');
    }
    const failures = rows.filter(row => [row.online,row.offline].some(phase => phase.result !== 'ok'));
    assert.equal(failures.length,0,'Materiais com falha: ' + JSON.stringify(failures.slice(0,8)));
    assert.deepEqual(errors, [], 'Erros JavaScript nas rotas auditadas');
    await context.close();
    console.log(engine,browser.version(),'·',rows.length,'materiais online e offline · iPhone 13 simulado');
  } finally {
    await browser.close();
    await network?.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
