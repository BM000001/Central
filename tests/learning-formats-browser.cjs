const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium, webkit, devices} = require('playwright');

const useWebKit = process.env.CENTRAL_BROWSER === 'webkit';
const origin = process.env.CENTRAL_URL || 'http://127.0.0.1:8151/';
const examples = path.resolve(__dirname,'fixtures/learning');
const types = new Set(['choice','boolean','short','essay','cloze','matching','ordering','problem']);
const storageKey = 'central-2027-v1';

function questions(value) {
  if (!value || typeof value !== 'object') return [];
  if (types.has(value.type) && value.prompt) return [value];
  return Object.values(value).flatMap(questions);
}

async function fixtures() {
  const paths = await fs.readdir(examples,{recursive:true});
  return (await Promise.all(paths.filter(file => file.endsWith('.json')).map(async file =>
    JSON.parse(await fs.readFile(path.join(examples,file),'utf8'))
  ))).filter(item => item.uid && item.model && questions(item).length);
}

async function attempt(page, id, expected) {
  const entry = await page.waitForFunction(({key,id,count}) => {
    const state = JSON.parse(localStorage.getItem(key) || '{}');
    const value = Object.entries(state.attempts || {}).find(([key]) => key.endsWith('/' + id))?.[1];
    return value?.history.length >= count ? value.history : null;
  }, {key:storageKey,id,count:expected.length}, {timeout:6000});
  assert.deepEqual((await entry.jsonValue()).map(({correct,assessment}) => ({correct,assessment})),expected,id);
}

async function solve(page, question) {
  const {type,id} = question;
  const exercise = page.locator('[data-exercise-id=' + JSON.stringify(id) + ']');
  await exercise.waitFor();
  assert.equal(await exercise.getAttribute('data-exercise-type'),type);
  const check = exercise.getByRole('button',{name:'Verificar',exact:true});
  const response = exercise.getByRole('textbox',{name:'Sua resposta',exact:true});
  const expected = [];
  const retry = exercise.getByRole('button',{name:'Tentar novamente',exact:true});
  switch (type) {
    case 'choice':
      await exercise.locator('.answer-list button').nth(question.answerIndex === 0 ? 1 : 0).click();
      expected.push({correct:false,assessment:'objective'});
      await attempt(page,id,expected);
      await retry.click();
      await exercise.locator('.answer-list button').nth(question.answerIndex).click();
      break;
    case 'boolean':
      await exercise.getByRole('button',{name:question.answer ? 'Falso' : 'Verdadeiro',exact:true}).click();
      expected.push({correct:false,assessment:'objective'});
      await attempt(page,id,expected);
      await retry.click();
      await exercise.getByRole('button',{name:question.answer ? 'Verdadeiro' : 'Falso',exact:true}).click();
      break;
    case 'short':
      await response.fill('Resposta fictícia incorreta para teste');
      await check.click();
      expected.push({correct:false,assessment:'objective'});
      await attempt(page,id,expected);
      await retry.click();
      await response.fill(question.answers[0]);
      await check.click();
      break;
    case 'cloze':
      for (const [i,blank] of question.blanks.entries()) {
        await exercise.getByRole('textbox',{name:blank.label || 'Lacuna ' + (i + 1),exact:true}).fill(blank.answers[0]);
      }
      await check.click();
      break;
    case 'matching':
      for (const {label,answer} of question.pairs) {
        await exercise.getByRole('combobox',{name:label,exact:true}).selectOption({label:answer});
      }
      await check.click();
      break;
    case 'ordering':
      for (const [i,item] of question.items.entries()) {
        await exercise.getByRole('combobox',{name:'Posição ' + (i + 1),exact:true}).selectOption({label:item});
      }
      await check.click();
      break;
    case 'problem':
      if (question.answers?.length) {
        await response.fill(question.answers[0]);
        await check.click();
        break;
      }
      // An open-ended problem has the same self-assessment flow as an essay.
    case 'essay': {
      const feedback = exercise.getByRole('button',{name:'Conferir resposta comentada',exact:true});
      await response.fill('Tentativa fictícia feita para testar a reflexão e os critérios da atividade.');
      await feedback.click();
      await exercise.getByRole('heading',{name:'Critérios de revisão'}).waitFor();
      await exercise.getByRole('button',{name:'Meu raciocínio corresponde',exact:true}).click();
      expected.push({correct:true,assessment:'self'});
      await attempt(page,id,expected);
      return {id,expected};
    }
    default: throw Error('Formato sem cenário: ' + type);
  }
  expected.push({correct:true,assessment:'objective'});
  await attempt(page,id,expected);
  assert.ok((await exercise.locator('.feedback[role=status]').innerText()).trim(),id + ' · sem feedback imediato');
  return {id,expected};
}

async function main() {
  const items = await fixtures();
  const allTypes = new Set(items.flatMap(item => questions(item).map(question => question.type)));
  assert.deepEqual(allTypes,types,'os exemplos de teste precisam cobrir os oito formatos');
  const browser = useWebKit ? await webkit.launch()
    : await chromium.launch({executablePath:process.env.CENTRAL_CHROMIUM,args:['--no-sandbox']});
  try {
    const context = await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block',locale:'pt-BR'});
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await context.route('**/editorial/library/index.json', async route => {
      const response = await route.fetch();
      const index = await response.json();
      index.items.push(...items.map(({uid,id,model,title,category,minutesEstimate}) => ({uid,id,model,title,category,minutesEstimate})));
      await route.fulfill({response,json:index});
    });
    let embedRequests = 0;
    await context.route('https://www.youtube-nocookie.com/embed/AAAAAAAAAAA*', async route => {
      embedRequests++;
      await route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><p>Player simulado sem rede externa</p>'});
    });
    for (const item of items) {
      const itemPath = item.uid.replace(':','/');
      await context.route('**/editorial/library/items/' + itemPath + '.json', route =>
        route.fulfill({status:200,json:item}));
    }
    const checked = new Map();
    for (const item of items) {
      const url = new URL(origin);
      url.hash = '/acervo/' + item.uid;
      await page.goto(url.href,{waitUntil:'domcontentloaded'});
      await page.locator('main [data-learning-model=' + JSON.stringify(item.model) + ']').waitFor();
      assert.equal(await page.locator('main details, main summary').count(),0,item.uid);
      for (const question of questions(item)) {
        checked.set(question.id,await solve(page,question));
        console.log(browser.browserType().name(),item.model,item.uid,question.type,question.id,'verificado');
      }
      if (item.model === 'workshop') {
        await page.getByRole('checkbox',{name:'Grade desenhada'}).check();
        await page.reload();
        await page.getByRole('checkbox',{name:'Grade desenhada'}).waitFor();
        assert.equal(await page.getByRole('checkbox',{name:'Grade desenhada'}).isChecked(),true);
        assert.equal(await page.getByRole('checkbox',{name:'Caminho conferido'}).isChecked(),false);
        console.log('Checklist da oficina conferido após recarga');
      }
      if (item.model === 'language') {
        await page.getByRole('link',{name:'Sessão 1',exact:true}).click();
        await page.locator('[data-exercise-id="ID-Q1"]').waitFor();
        assert.equal(await page.locator('[data-exercise-id="ID-Q4"]').count(),0);
        await page.getByRole('link',{name:'Próxima sessão'}).click();
        await page.locator('[data-exercise-id="ID-Q4"]').waitFor();
        assert.equal(await page.locator('[data-exercise-id="ID-Q1"]').count(),0);
        console.log('Sessões de idioma exibem os exercícios correspondentes');
      }
      if (item.model === 'video') {
        assert.equal(embedRequests,0);
        assert.equal(await page.locator('main iframe').count(),0);
        await page.getByRole('button',{name:'Reproduzir vídeo incorporado'}).click();
        await page.frameLocator('iframe[title="Player de teste simulado"]').getByText('Player simulado sem rede externa').waitFor();
        assert.equal(embedRequests,1);
        console.log('Player nocookie isolado: ativação deliberada, sem reprodução externa');
      }
    }
    await page.reload();
    for (const {id,expected} of checked.values()) await attempt(page,id,expected);
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),browser.version(),checked.size,'registros conferidos após recarga');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
