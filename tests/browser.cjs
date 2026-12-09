const {interruptibleOrigin} = require('./browser-origin.cjs');
const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

let base = process.env.CENTRAL_URL ?? 'http://localhost:3000/';
const executablePath = process.env.CENTRAL_CHROMIUM;
const webkitRequested = process.env.CENTRAL_BROWSER === 'webkit';
const contextOptions = webkitRequested ? devices['iPhone 13'] : {};
async function visit(page, path) {
  await page.goto(base + path);
  const hash = new URL(base + path).hash || '#/';
  await page.waitForFunction(expected => document.querySelector('main').dataset.route === expected, hash);
}

async function main() {
  const engine = webkitRequested ? webkit : chromium;
  const browser = await engine.launch(!webkitRequested && executablePath ? {executablePath, args:['--no-sandbox']} : {});
  let network;
  try {
    if (webkitRequested) {
      network = await interruptibleOrigin(base);
      base = network.url;
    }
    for (const [theme, width] of [['estudio',320],['papel',390],['pulso',1280]]) {
      const context = await browser.newContext({...contextOptions, viewport:{width,height:850}, reducedMotion:'reduce'});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await visit(page, '?tema=' + theme);
      assert.equal(await page.locator('main').getAttribute('data-screen'),'today');
      const sections = page.getByRole('navigation',{name:'Seções da Central'});
      assert.equal(await sections.getByRole('link').count(),4);
      for (const route of ['explorar','escuta','progress','today']) {
        const link = sections.locator('a[href="#/' + route + '"]');
        await link.click();
        await page.waitForFunction(target => document.querySelector('main').dataset.screen === target, route);
        assert.equal(await link.getAttribute('aria-current'),'page');
        await page.waitForFunction(() => document.activeElement.tagName === 'H1');
        assert.equal(await page.locator('main details, main summary').count(),0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      for (const route of ['english/E01.1','item/A05','cpor/topic/M01','diary','item/D04']) {
        await visit(page, '?tema=' + theme + '#/' + route);
        await page.locator('h1').waitFor();
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      assert.deepEqual(errors, []);
      await context.close();
      console.log(theme, width, 'px · Hoje direto, navegação inferior, cinco rotas, foco e largura');
    }

    const clockContext = await browser.newContext({...contextOptions,timezoneId:'America/Sao_Paulo'});
    try {
      const page = await clockContext.newPage();
      await page.clock.install({time:new Date('2026-12-09T02:59:55Z')});
      await visit(page,'?tema=claro');
      await page.locator('main time[datetime="2026-12-08"]').first().waitFor();
      await page.clock.fastForward(10000);
      await page.locator('main time[datetime="2026-12-09"]').first().waitFor();
      await visit(page,'#/today/2026-12-08');
      await page.locator('main time[datetime="2026-12-08"]').first().waitFor();
      console.log('Hoje acompanha a data local à meia-noite; plano histórico mantém a data selecionada');
    } finally {
      await clockContext.close();
    }

    const context = await browser.newContext({...contextOptions, viewport:{width:390,height:850},acceptDownloads:true});
    const page = await context.newPage();
    await visit(page, '#/cpor/diagnostic/0');
    const before = await page.locator('.card h2').innerText();
    await page.getByRole('link',{name:'Próxima questão'}).click();
    await page.waitForFunction(() => document.querySelector('main').dataset.route === '#/cpor/diagnostic/1');
    const after = await page.locator('.card h2').innerText();
    assert.notEqual(before, after);
    await page.locator('.answer-list button').first().focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'feedback');

    await visit(page, '#/english/E01.1');
    assert.equal(await page.getByRole('button',{name:'Verificar'}).count(),0);
    await page.getByRole('button',{name:'Registrar que estudei a explicação'}).click();
    await page.getByLabel('Sua resposta').fill('am');
    await page.getByRole('button',{name:'Verificar'}).click();
    assert.match(await page.locator('.feedback').filter({hasText:'Correto.'}).innerText(),/Correto/);

    await visit(page, '#/cpor/topic/P06');
    await page.getByRole('button',{name:'Registrar estudo e abrir prática'}).click();
    await page.getByLabel('Sua resposta').first().fill('a');
    await page.getByRole('button',{name:'Verificar'}).first().click();
    assert.match(await page.locator('.feedback').first().innerText(), /Resposta esperada: à/);
    await visit(page, '#/cpor/simulation');
    await page.getByRole('button',{name:'Iniciar uma nova sessão'}).click();
    await page.getByLabel('Sua resposta').fill('à');
    assert.equal(await page.getByText('Resposta de referência:', {exact:false}).count(), 0);
    await page.getByRole('button',{name:'Entregar simulado'}).click();
    await page.getByRole('heading',{name:'Resultado da sessão'}).waitFor();
    assert.match(await page.locator('main').innerText(), /1 acertos em 1 respostas/);

    await visit(page, '#/today/2026-12-07');
    const plan = await page.locator('.card h2').first().innerText();
    await page.getByRole('button',{name:'Começar estudo',exact:true}).click();
    await page.getByRole('heading',{name:'Diagnóstico CPOR'}).waitFor();
    await visit(page, '#/today/2026-12-07');
    const priority = page.locator('.ed-day-hero').filter({has: page.getByRole('heading',{name:'Diagnóstico inicial CPOR'})});
    await priority.getByRole('button',{name:'Pausar',exact:true}).click();
    await page.reload();
    assert.match(await page.locator('.card').first().innerText(), /Pausada/);
    await visit(page, '#/today/2026-12-08');
    assert.notEqual(await page.locator('.card h2').first().innerText(),plan);
    await visit(page, '#/calendar');
    assert.equal(await page.locator('.calendar li').count(),59);

    await visit(page, '#/diary');
    await page.getByLabel('Título').fill('Rascunho local');
    await page.getByLabel('Entrada',{exact:true}).fill('Registro de teste');
    await page.reload();
    assert.equal(await page.getByLabel('Entrada',{exact:true}).inputValue(),'Registro de teste');
    await page.getByRole('button',{name:'Guardar entrada'}).click();
    assert.equal(await page.getByRole('link',{name:'Rascunho local'}).count(),1);
    await page.getByLabel('Buscar no diário').fill('não existe');
    assert.equal(await page.getByRole('link',{name:'Rascunho local'}).count(),0);

    await visit(page, '#/bible');
    assert.equal(await page.getByRole('link',{name:'Reabrir a passagem em NVI no YouVersion'}).count(),0);
    await page.getByLabel('Livro',{exact:true}).selectOption('Lucas');
    await page.getByLabel('Capítulo',{exact:true}).fill('2');
    await page.getByLabel('Versículo ou intervalo lido').fill('1–3');
    await page.getByRole('button',{name:'Confirmar passagem lida'}).click();
    await page.reload();
    assert.match(await page.getByRole('link',{name:'Reabrir a passagem em NVI no YouVersion'}).getAttribute('href'), /LUK.2.1-3/);
    await visit(page, '#/library');
    assert.equal(await page.locator('.card').first().locator('.shelf li').count(),22);

    await visit(page, '#/settings');
    const input = page.getByLabel('Importar backup ou histórico privado');
    await input.setInputFiles({name:'invalido.json',mimeType:'application/json',buffer:Buffer.from('{"version":43}')});
    await page.locator('#status').getByText('Backup inválido ou de versão incompatível.').waitFor();
    await input.setInputFiles({name:'historico-teste.json',mimeType:'application/json',
      buffer:Buffer.from(JSON.stringify({kind:'central-reading-history',version:1,finished:['Livro fictício'],unfinished:[]}))});
    await page.locator('#status').getByText(/Histórico importado/).waitFor();
    await visit(page, '#/library/' + encodeURIComponent('Livro fictício'));
    assert.match(await page.locator('main').innerText(), /Nenhuma página ou capítulo registrado/);
    await visit(page, '#/settings');
    const download = page.waitForEvent('download');
    await page.getByRole('button',{name:'Exportar dados'}).click();
    assert.match((await download).suggestedFilename(),/central-backup/);
    await page.evaluate(async () => {
      await Promise.race([navigator.serviceWorker.ready, new Promise((_,reject) => setTimeout(() => reject(Error('Sem worker ativo')),10000))]);
    });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    if (network) network.disconnect();
    else await context.setOffline(true);
    await visit(page, '?tema=papel#/item/B01');
    assert.match(await page.locator('h1').innerText(),/Bíblia/);
    await visit(page, '#/diary');
    assert.equal(await page.getByRole('link',{name:'Rascunho local'}).count(),1);
    console.log('Diagnóstico, correção de crase, simulado, agenda, diário, Bíblia, estante, backup e offline');
    await context.close();
  } finally {
    await browser.close();
    await network?.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
