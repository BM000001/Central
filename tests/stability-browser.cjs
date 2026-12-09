const {interruptibleOrigin} = require('./browser-origin.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {chromium, webkit, devices} = require('playwright');

const useWebKit = process.env.CENTRAL_BROWSER === 'webkit';
let base = process.env.CENTRAL_URL || 'http://localhost:8151/';
const profile = {...devices['iPhone 13'], acceptDownloads:true};
const storageKey = 'central-2027-v1';

(async () => {
  const browser = useWebKit ? await webkit.launch()
    : await chromium.launch({executablePath:process.env.CENTRAL_CHROMIUM, args:['--no-sandbox']});
  let network;
  try {
    network = await interruptibleOrigin(base);
    base = network.url;
    const context = await browser.newContext(profile);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const section = page.locator('.sections');
    const card = name => page.locator('.card').filter({has:page.getByRole('heading', {name})});
    async function open(route, target = page) {
      await target.goto(base + '?tema=papel#/' + route, {waitUntil:'domcontentloaded'});
      await target.locator('main h1').waitFor();
      await target.locator('[aria-busy=true]').waitFor({state:'detached'});
    }
    const control = (name, exact = true) => page.getByRole('button', {name, exact});
    const readStorage = target => target.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
    const backup = async target => {
      const file = target.waitForEvent('download');
      await target.getByRole('button',{name:'Exportar dados'}).click();
      return fs.readFile(await (await file).path());
    };

    await open('today/2026-12-07');
    const priority = card('Diagnóstico inicial CPOR');
    await priority.getByRole('button',{name:'Substituir por',exact:false}).click();
    const cards = page.locator('.card').filter({has:page.getByRole('heading',{name:/Inglês · Nome e origem/})});
    assert.equal(await cards.count(), 1);
    await control('Restaurar prioridade').click();
    assert.equal(await cards.count(), 1);
    await cards.getByRole('button',{name:'Iniciar'}).click();
    await page.waitForURL(url => url.hash === '#/acervo/ingles:E01/1');
    await page.goBack();
    await cards.getByRole('button',{name:'Pausar'}).click();
    await page.reload();
    assert.match(await cards.innerText(), /Pausada/);
    await cards.getByRole('button',{name:'Adiar'}).click();
    assert.match(await cards.innerText(), /Adiada/);
    assert.equal(await control('Substituir por',false).count(), 0);
    await cards.getByRole('button',{name:'Continuar'}).click();
    await page.waitForURL(url => url.hash === '#/acervo/ingles:E01/1');
    await page.reload();
    await page.getByRole('link',{name:'Voltar ao plano',exact:true}).waitFor();
    await page.getByRole('button',{name:'Concluir atividade no plano',exact:true}).click();
    await page.waitForURL(url => url.hash === '#/today/2026-12-07');
    assert.match(await cards.innerText(), /Concluída/);
    await section.getByRole('link',{name:'Progresso'}).click();
    await page.getByText('1 atividade concluída ou revisada.').waitFor();

    await open('today/2026-12-08');
    await page.getByRole('link',{name:'Planejar dia',exact:true}).click();
    await page.waitForURL(url => url.hash === '#/planejamento/2026-12-08');
    await page.getByLabel('Minutos para este dia').fill('180');
    await control('Guardar tempo para esta data').click();
    for (const item of ['A03','A09']) {
      await open('acervo/artigos:' + item);
      await control('Adicionar à fila').focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Remover da fila');
    }
    await open('today/2026-12-08');
    await page.getByText('Sugestão da fila').waitFor();
    await page.getByRole('heading',{name:/Manuscritos/}).waitFor();
    await open('explorar/fila');
    await control('Subir').focus();
    await page.keyboard.press('Enter');
    assert.match(await page.locator('.shelf li').first().innerText(), /criptografia/i);
    assert.match(await page.evaluate(() => document.activeElement.textContent), /criptografia/i);
    await open('today/2026-12-08');
    await page.getByRole('heading',{name:/criptografia/i}).waitFor();
    await open('today/2026-12-12');
    assert.equal(await page.getByText('Sugestão da fila').count(), 0);

    await open('escuta');
    const episode = page.locator('.audio-player').filter({has:page.getByRole('heading',{name:/Ciência Suja/})});
    await episode.getByLabel('Último trecho ou minuto ouvido').fill('12:40');
    await episode.getByRole('button',{name:'Guardar posição'}).click();
    await episode.getByText('Retomar em 12:40').waitFor();
    await episode.getByRole('button',{name:'Marcar como concluído'}).click();
    await page.getByRole('link',{name:'Áudios'}).click();
    await page.getByRole('heading',{name:'Finding the library'}).waitFor();
    await page.reload();
    await page.getByRole('heading',{name:'Finding the library'}).waitFor();
    await open('acervo/escuta:D04');
    await page.getByText('Retomar em 12:40').waitFor();

    await open('acervo/cpor:M07');
    await control('Registrar estudo da explicação').click();
    await open('simulado');
    await control('Iniciar com os tópicos estudados').click();
    await page.getByLabel('Sua resposta').fill('Rascunho do simulado');
    await open('simulado');
    await page.getByRole('link',{name:'Continuar simulado'}).click();
    assert.equal(await page.getByLabel('Sua resposta').inputValue(), 'Rascunho do simulado');
    await control('Encerrar e corrigir').click();
    await page.getByText('Rascunho do simulado').waitFor();
    await open('simulado');
    await control('Iniciar com os tópicos estudados').click();
    assert.equal(JSON.parse((await readStorage(page)).notebook['editorial/simulado/historico'])[0].answers[0], 'Rascunho do simulado');

    await open('diary');
    await page.getByLabel('Entrada',{exact:true}).fill('Rascunho fictício para restauração');
    await open('settings');
    const expected = await readStorage(page);
    const bytes = await backup(page);
    assert.deepEqual(JSON.parse(bytes), expected);

    const clean = await browser.newContext(profile);
    const restored = await clean.newPage();
    await open('settings', restored);
    assert.equal(await readStorage(restored), null);
    restored.on('dialog', dialog => dialog.accept());
    await restored.getByLabel('Importar backup ou histórico privado').setInputFiles({
      name:'backup-ficticio.json', mimeType:'application/json', buffer:bytes
    });
    await restored.getByText('Backup restaurado.').waitFor();
    await restored.reload();
    assert.deepEqual(await readStorage(restored), expected);
    assert.deepEqual(JSON.parse(await backup(restored)), expected);
    await open('escuta',restored);
    await restored.locator('.audio-player').filter({has:restored.getByRole('heading',{name:/Ciência Suja/})})
      .getByRole('button',{name:'Desmarcar conclusão'}).waitFor();
    await clean.close();

    await open('acervo/habilidades:F02');
    await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
    await control('Guardar mídias locais para uso offline').click();
    await page.getByText('Mídias locais disponíveis offline.').waitFor();
    const localMedia = await page.locator('main video[src$=".mp4"], main audio[src$=".wav"]').evaluateAll(nodes =>
      nodes.map(node => node.getAttribute('src')));
    assert.equal(new Set(localMedia).size,2,'F02 deve manter o vídeo e o áudio próprios');

    await open('acervo/artigos:A03');
    await page.locator('.reading').first().waitFor();
    network.disconnect();
    await page.reload();
    await page.locator('.reading').first().waitFor();
    await open('acervo/habilidades:F02');
    const chunks = await page.evaluate(async urls => Promise.all(urls.map(async url => {
      const response = await fetch(url,{headers:{Range:'bytes=0-31'}});
      return {status:response.status,range:response.headers.get('content-range'),length:(await response.arrayBuffer()).byteLength};
    })), [...new Set(localMedia)]);
    for (const part of chunks) {
      assert.equal(part.status,206,'mídia offline precisa atender requisição parcial');
      assert.match(part.range,/^bytes 0-31\/\d+$/);
      assert.equal(part.length,32);
    }
    await open('escuta');
    await episode.getByText('Retomar em 12:40').waitFor();
    await episode.getByRole('button',{name:'Desmarcar conclusão'}).waitFor();
    await open('today/2026-12-08');
    await page.locator('.ed-day-hero img').first().waitFor();
    await open('diary');
    assert.equal(await page.getByLabel('Entrada',{exact:true}).inputValue(), 'Rascunho fictício para restauração');
    assert.deepEqual(errors, []);
    const screenshot = process.env.CENTRAL_SCREENSHOT;
    if (screenshot) {
      await open('today/2026-12-08');
      await page.screenshot({path:screenshot});
    }
    network.reconnect();
    network.deny();
    const response = await page.reload();
    assert.equal(response.status(), 403);
    assert.match(await page.locator('body').innerText(), /Sessão encerrada/);
    console.log(browser.browserType().name(), browser.version(),
      '· iPhone 13 · Hoje, Progresso, fila, Escuta, simulado, backup em contexto limpo, mídias locais offline (206) e resposta 403');
    await context.close();
  } finally {
    await browser.close();
    await network?.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
