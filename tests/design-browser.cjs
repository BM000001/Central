const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium, webkit, devices} = require('playwright');

const useWebKit = process.env.CENTRAL_BROWSER === 'webkit';
const origin = process.env.CENTRAL_URL || 'http://127.0.0.1:8151/';
const output = process.env.CENTRAL_DESIGN_OUTPUT;
const profile = {...devices['iPhone 13'], locale:'pt-BR', reducedMotion:'reduce', timezoneId:'America/Sao_Paulo'};
const captureDate = new Date('2026-12-08T15:00:00Z');
const routes = [
  ['hoje', ''],
  ['explorar', 'explorar'],
  ['escuta', 'escuta'],
  ['progresso', 'progress'],
  ['aprendizagem', 'acervo/dossies:B01'],
  ['configuracoes', 'settings']
];

const assets = async page => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images].filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    });
    await Promise.all(images.map(image => image.decode().catch(() => {})));
  });
};

async function audit(page, theme, route, mobile) {
  const url = new URL(origin);
  url.searchParams.set('tema', theme);
  url.hash = '/' + route;
  await page.goto(url.href, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(hash => document.querySelector('main').dataset.route === hash, url.hash);
  await page.locator('main h1').waitFor();
  await page.waitForFunction(() => !document.querySelector('main [aria-busy=true]'));
  if (!route) {
    assert.equal(await page.locator('main').getAttribute('data-screen'),'today');
    await page.locator('.ed-day-hero .ed-session-visual img').first().waitFor();
  }
  assert.equal(await page.locator('main h1').count(),1,route);
  assert.equal(await page.locator('main details, main summary').count(),0,route + ' · conteúdo retrátil');
  assert.equal(await page.locator('html').getAttribute('data-appearance'), theme, route);
  await assets(page);
  const metrics = await page.evaluate(() => {
    const nav = document.querySelector('.sections');
    const navRect = nav.getBoundingClientRect();
    return {
      heading: document.querySelector('main h1').innerText,
      headingFont: getComputedStyle(document.querySelector('main h1')).fontFamily,
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      viewport: {width: innerWidth, height: innerHeight},
      pageWidth: document.documentElement.scrollWidth,
      navigationBottom: navRect.bottom,
      navigationTop: navRect.top,
      studyActionBottom: document.querySelector('.ed-day-hero .primary')?.getBoundingClientRect().bottom,
      navTargets: [...nav.querySelectorAll('a')].map(link => {
        const rect = link.getBoundingClientRect();
        return {text: link.innerText, width: rect.width, height: rect.height};
      }),
      brokenImages: [...document.images]
        .filter(img => {
          const rect = img.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
        })
        .filter(img => !img.complete || !img.naturalWidth).map(img => img.getAttribute('src'))
    };
  });
  assert.ok(metrics.pageWidth <= metrics.viewport.width, route + ' · rolagem horizontal');
  assert.equal(metrics.colorScheme, theme === 'escuro' ? 'dark' : 'light', route + ' · esquema nativo incompatível');
  assert.match(metrics.headingFont, /(?:^|[ ,-])serif(?:$|,)/i, route + ' · títulos devem ter fallback serifado');
  assert.deepEqual(metrics.brokenImages, [], route + ' · imagens da primeira dobra indisponíveis');
  if (mobile) {
    assert.ok(Math.abs(metrics.navigationBottom - metrics.viewport.height) < 3, route + ' · navegação deve tocar a borda inferior');
    assert.ok(metrics.navTargets.length >= 4, route + ' · faltam seções na navegação');
    assert.ok(metrics.navTargets.every(target => target.width >= 44 && target.height >= 44),
      route + ' · alvo menor que 44 px: ' + JSON.stringify(metrics.navTargets));
  }
  return metrics;
}

async function main() {
  const browser = useWebKit ? await webkit.launch()
    : await chromium.launch({executablePath:process.env.CENTRAL_CHROMIUM, args:['--no-sandbox']});
  const engine = browser.browserType().name();
  try {
    const context = await browser.newContext(profile);
    const page = await context.newPage();
    await page.clock.setFixedTime(captureDate);
    const failures = [];
    const backgrounds = new Map();
    const firstFold = [];
    page.on('pageerror', error => failures.push(error.message));
    page.setDefaultTimeout(10000);
    if (output) await fs.mkdir(output,{recursive:true});
    for (const theme of ['claro','escuro']) {
      for (const [name,route] of routes) {
        const result = await audit(page, theme, route, true);
        backgrounds.set(theme,result.bodyBackground);
        if (name === 'hoje') firstFold.push([theme,result.studyActionBottom,result.navigationTop]);
        if (output) await page.screenshot({
          path:path.join(output,engine + '-iphone13-' + theme + '-' + name + '.png'),
          scale:'css', animations:'disabled'
        });
        console.log(engine, browser.version(), 'iPhone 13 simulado',
          result.viewport.width + '×' + result.viewport.height, theme, result.heading);
      }
      const nav = page.getByRole('navigation',{name:'Seções da Central'});
      for (const [label,route] of [['Hoje','today'],['Explorar','explorar'],['Escuta','escuta'],['Progresso','progress']]) {
        const link = nav.getByRole('link',{name:label});
        await link.tap();
        await page.waitForURL(url => url.hash === '#/' + route);
        await page.waitForFunction(target => document.querySelector('main').dataset.route === '#/' + target,route);
        assert.equal(await link.getAttribute('aria-current'),'page');
        assert.equal(await page.locator('html').getAttribute('data-appearance'),theme);
      }
    }
    assert.notEqual(backgrounds.get('claro'), backgrounds.get('escuro'), 'alternância deve mudar o fundo da página');
    await audit(page, 'claro', 'explorar', true);
    await page.getByRole('combobox',{name:'Área',exact:true}).selectOption('dossies');
    await page.getByRole('combobox',{name:'Ordenar materiais',exact:true}).selectOption('title');
    const sorted = await page.locator('main .shelf li a').allTextContents();
    assert.ok(sorted.length > 2);
    assert.deepEqual(sorted,[...sorted].sort((a,b) => a.localeCompare(b,'pt-BR')));
    await page.getByRole('searchbox',{name:'Buscar no acervo'}).fill('B01');
    assert.equal(await page.locator('main .shelf li a').count(),1);
    assert.equal(await page.locator('main .shelf li a').getAttribute('href'),'#/acervo/dossies:B01');
    await page.getByRole('searchbox',{name:'Buscar no acervo'}).fill('');

    await audit(page,'claro','acervo/dossies:B01',true);
    assert.equal(await page.locator('.reader-navigation button[hidden]').isVisible(), false);
    const chapter = page.locator('.reader-navigation li button').first();
    const chapterTitle = await chapter.innerText();
    await chapter.click();
    await page.reload();
    await page.getByRole('button',{name:'Retomar leitura'}).click();
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()),chapterTitle);
    await audit(page,'claro','escuta',true);
    const episode = page.locator('.audio-player').filter({has:page.getByRole('heading',{name:/Ciência Suja/})});
    await episode.getByRole('button',{name:'Marcar como concluído'}).click();
    await page.reload();
    await episode.getByRole('button',{name:'Desmarcar conclusão'}).click();
    await page.reload();
    await episode.getByRole('button',{name:'Marcar como concluído'}).waitFor();
    console.log(engine, 'filtros, ordenação, retomada de leitura e conclusão reversível de episódio');
    await audit(page, 'claro', 'settings', true);
    await page.getByRole('combobox',{name:'Tema',exact:true}).selectOption('Escuro');
    await page.getByRole('button',{name:'Aplicar aparência'}).click();
    await page.waitForFunction(() => document.documentElement.dataset.appearance === 'escuro');
    assert.equal(new URL(page.url()).searchParams.has('tema'),false);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.appearance === 'escuro');
    assert.equal(await page.getByRole('combobox',{name:'Tema',exact:true}).inputValue(),'Escuro');

    await audit(page,'escuro','acervo/cpor:M07',true);
    await page.getByRole('button',{name:'Registrar estudo da explicação'}).click();
    await page.getByRole('link',{name:'Prática independente'}).click();
    await page.getByRole('button',{name:'Retângulo de lados 2r e h',exact:true}).click();
    await page.locator('.feedback').first().getByText(/Correto/).waitFor();
    await audit(page,'escuro','progress',true);
    const result = page.locator('main meter[aria-label^=CPOR]');
    assert.equal(await result.count(),1);
    assert.equal(await result.evaluate(element => element.value),1);
    assert.equal(await result.evaluate(element => element.max),1);
    if (output) {
      await result.scrollIntoViewIfNeeded();
      await page.screenshot({
        path:path.join(output,engine + '-iphone13-escuro-progresso-exemplo-testado.png'),
        scale:'css', animations:'disabled'
      });
    }
    console.log(engine, 'preferência persistida e gráfico de CPOR derivado de uma tentativa registrada pela interface');
    assert.deepEqual(failures, []);
    await context.close();
    for (const viewport of [{width:320,height:568},{width:1280,height:800}]) {
      const spotContext = await browser.newContext({viewport, locale:'pt-BR', reducedMotion:'reduce'});
      const spotPage = await spotContext.newPage();
      await spotPage.clock.setFixedTime(captureDate);
      try {
        for (const theme of ['claro','escuro']) {
          for (const [,route] of routes) await audit(spotPage,theme,route,viewport.width < 600);
        }
        console.log(engine, viewport.width + '×' + viewport.height, '12 verificações de largura, imagens e tema');
      } finally {
        await spotContext.close();
      }
    }
    for (const [theme,actionBottom,navTop] of firstFold) {
      assert.ok(actionBottom <= navTop,
        theme + ' · ação de estudo abaixo da primeira dobra (' + actionBottom + ' > ' + navTop + ')');
      console.log(engine, theme, 'ação de estudo termina em ' + actionBottom.toFixed(0) + ' px, antes da navegação em ' + navTop + ' px');
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
