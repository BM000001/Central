const {interruptibleOrigin} = require('./browser-origin.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium, webkit, devices} = require('playwright');
let base = process.env.CENTRAL_URL ?? 'http://127.0.0.1:8151/';
const webkitPath = process.env.CENTRAL_WEBKIT_PATH;
const cookiePath = process.env.CENTRAL_ACCESS_COOKIE_FILE;

(async () => {
  const useWebKit = process.env.CENTRAL_BROWSER === 'webkit' || webkitPath;
  const browser = useWebKit
    ? await webkit.launch({executablePath:webkitPath})
    : await chromium.launch({executablePath:process.env.CENTRAL_CHROMIUM, args:['--no-sandbox']});
  let network;
  try {
    if (useWebKit && !cookiePath) {
      network = await interruptibleOrigin(base);
      base = network.url;
    }
    const context = await browser.newContext({...devices['iPhone 13'], reducedMotion:'reduce'});
    if (cookiePath) await context.addCookies(JSON.parse(fs.readFileSync(cookiePath, 'utf8')));
    const page = await context.newPage();
    const exceptions = [];
    page.on('pageerror', error => exceptions.push(error.message));
    const h1 = () => page.locator('main h1');
    const open = async (route, theme='papel') => {
      const url = new URL('?tema=' + theme + '#/' + route, base);
      await page.goto(url.href, {waitUntil:'domcontentloaded'});
      await h1().waitFor();
      await page.locator('[aria-busy=true]').waitFor({state:'detached'});
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, route);
    };

    for (const theme of ['estudio','papel','pulso']) {
      await open('', theme);
      assert.equal(await page.locator('main').getAttribute('data-screen'),'today');
      const navigation = page.getByRole('navigation',{name:'Seções da Central'});
      assert.equal(await navigation.getByRole('link').count(),4);
      await navigation.getByRole('link',{name:'Explorar',exact:true}).click();
      await page.getByRole('searchbox',{name:'Buscar no acervo'}).fill('Geometria espacial');
      assert.match(await page.locator('main').innerText(), /1 resultado/);
      await page.getByRole('link',{name:/Geometria espacial/}).click();
      await page.locator('.reading').first().waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1');
      assert.ok(await page.locator('.reading img').count() >= 3);
    }
    await open('acervo/cpor:M07/pratica');
    assert.equal(await page.getByRole('button',{name:'Registrar estudo da explicação'}).count(),0);
    assert.ok(await page.locator('[data-exercise-type]').count() > 0,'prática não exige etapas intermediárias');
    await page.getByRole('link',{name:'Voltar à explicação'}).click();
    await page.getByRole('button',{name:'Registrar estudo da explicação'}).click();
    await page.getByRole('link',{name:'Prática independente'}).click();
    await page.getByRole('button',{name:'Retângulo de lados 2r e h',exact:true}).click();
    assert.match(await page.locator('.feedback').first().innerText(), /Correto/);

    await open('simulado');
    await page.getByRole('button',{name:'Iniciar com os tópicos estudados'}).click();
    await page.getByLabel('Sua resposta').fill('Resolve-se a partir do volume da parte vazia.');
    assert.equal(await page.getByText('Resposta de referência',{exact:true}).count(),0);
    await page.getByRole('button',{name:'Encerrar e corrigir'}).click();
    await page.getByText('Resposta de referência',{exact:true}).first().waitFor();
    assert.match(await page.locator('main').innerText(), /parte vazia/);

    await open('acervo/ingles:E04/2');
    const reading = (await page.locator('.reading').allTextContents()).join(' ');
    assert.match(reading, /Dar direções/);
    assert.doesNotMatch(reading, /Sessão 3/);
    await page.getByRole('button',{name:'Registrar estudo da explicação'}).click();
    const essay = page.locator('[data-exercise-type="essay"]').first();
    await essay.getByRole('textbox',{name:'Sua resposta'}).fill('Resposta fictícia de teste para praticar como dar direções.');
    await essay.getByRole('button',{name:'Conferir resposta comentada'}).click();
    await essay.getByRole('button',{name:'Preciso revisar'}).click();
    assert.match(await essay.locator('.feedback').innerText(), /incluída na revisão/);

    for (const article of ['A03','A09']) {
      await open('acervo/artigos:' + article);
      if (await page.getByRole('button',{name:'Remover da fila'}).count()) await page.getByRole('button',{name:'Remover da fila'}).click();
      await page.getByRole('button',{name:'Adicionar à fila'}).click();
      if (article === 'A03') {
        const local = await page.getByRole('link',{name:'Abrir PDF integral'}).getAttribute('href');
        const pdf = await page.evaluate(async url => {
          const response = await fetch(url, {headers:{range:'bytes=0-1023'}});
          const bytes = new Uint8Array(await response.arrayBuffer());
          return {status:response.status, type:response.headers.get('content-type'),
            magic:new TextDecoder().decode(bytes.subarray(0,5))};
        }, local);
        assert.ok([200,206].includes(pdf.status));
        assert.match(pdf.type, /application\/pdf/);
        assert.equal(pdf.magic, '%PDF-');
      } else {
        assert.match(await page.getByRole('link',{name:'Abrir publicação original'}).getAttribute('href'), /pesquisa.fapesp/);
        assert.match(await page.getByRole('link',{name:'Abrir na fonte'}).getAttribute('href'), /cmu.edu/);
      }
    }
    await open('explorar/fila');
    assert.match(await page.locator('.shelf li').first().innerText(), /Manuscritos/);
    await page.getByRole('button',{name:'Subir'}).click();
    await page.getByRole('button',{name:'Descer'}).waitFor();
    await page.reload();
    assert.match(await page.locator('.shelf li').first().innerText(), /criptografia/);

    await open('escuta');
    assert.equal(await page.locator('main .audio-player').count(),6);
    await page.getByRole('link',{name:'Áudios'}).click();
    await page.getByRole('heading',{name:'Finding the library'}).waitFor();
    await page.getByRole('link',{name:'Cinema'}).click();
    await page.waitForFunction(() => document.querySelectorAll('main .audio-player').length === 6);

    await open('acervo/dossies:B08');
    await page.locator('iframe').scrollIntoViewIfNeeded();
    const simulator = page.frameLocator('iframe');
    await simulator.getByRole('button',{name:'Calcular'}).click();
    assert.match(await simulator.locator('body').innerText(), /95/);
    await open('acervo/habilidades:F04');
    await page.locator('iframe').scrollIntoViewIfNeeded();
    await page.frameLocator('iframe').getByRole('button',{name:'Avançar'}).click();
    assert.match(await page.frameLocator('iframe').locator('#status').innerText(), /2/);
    await open('acervo/habilidades:F02');
    await page.locator('video').first().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('video')?.duration === 20);
    await page.waitForFunction(() => document.querySelector('audio')?.duration === 24);

    const screenshot = process.env.CENTRAL_SCREENSHOT;
    if (screenshot) await page.screenshot({path:screenshot});
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, {once:true}));
    });
    await open('acervo/artigos:A03');
    if (network) network.disconnect();
    else await context.setOffline(true);
    await page.reload();
    await page.locator('.reading').first().waitFor();
    assert.match(await h1().innerText(), /Manuscritos/);
    if (network) network.reconnect();
    else await context.setOffline(false);
    assert.deepEqual(exceptions, []);
    console.log('Três temas, teclado/foco, busca, fila persistente, treino, revisão, simulado, inglês, originais, dois simuladores, piano e leitura offline: OK.');
  } finally {
    await browser.close();
    await network?.close();
  }
})().catch(error => { console.error(error.message); process.exitCode=1; });
