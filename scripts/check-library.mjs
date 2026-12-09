#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {decodeLearningIndex, decodeLearningItem} from '../src/learning-schema.mjs';

const root = process.argv[2] || 'editorial/library';
const readJson = async filename => JSON.parse(await readFile(filename, 'utf8'));
const [library, base] = await Promise.all([
  readJson(join(root, 'index.json')).then(decodeLearningIndex),
  readJson(new URL('../editorial/learning/index.json', import.meta.url)).then(decodeLearningIndex)
]);
decodeLearningIndex({...base,items:[...base.items, ...library.items]});
for (const row of library.items) {
  const [domain,id] = row.uid.split(':');
  const item = decodeLearningItem(await readJson(join(root,'items',domain,id + '.json')), row.uid);
  for (const field of ['title','model','category','minutesEstimate']) {
    if ((row[field] ?? null) !== (item[field] ?? null)) throw new Error('Índice diverge de ' + row.uid + ' em ' + field);
  }
  for (const block of item.blocks) {
    if (block.type === 'richText' && /<\s*\/?\s*(?:details|summary|script|style|iframe|input|form|button|object|embed)\b|\son\w+\s*=/i.test(block.html)) {
      throw new Error('Use blocos registrados, sem controles embutidos, em ' + row.uid);
    }
  }
}
console.log(library.items.length + ' fichas da Biblioteca validadas.');
