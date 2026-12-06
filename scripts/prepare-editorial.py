#!/usr/bin/env python3
"""Build the public, versioned Central editorial bundle from the reviewed workspace."""
import collections
import hashlib
import json
import mimetypes
from pathlib import Path
import re
import shutil
import subprocess
import sys
from urllib.parse import quote, unquote, urlsplit

from lxml import html

root = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True)
assets = {}

def read(name):
    return json.loads((root / name).read_text())

def write(name, value):
    target = out / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n')

def copy_source(name):
    dst = out / 'sources' / name
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / name, dst)
    return './editorial/sources/' + quote(name, safe='/')

def promote_asset(name):
    source = (root / name).resolve()
    name = source.relative_to(root).as_posix()
    if name not in assets:
        assert source.is_file(), name
        assert source.suffix.lower() in {'.jpg','.jpeg','.png','.svg','.gif','.webp','.pdf','.mp4','.wav','.mp3','.html'}, name
        location = out / 'files' / name
        location.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, location)
        mime = mimetypes.guess_type(name)[0]
        assets[name] = dict(path='files/' + name, sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                            bytes=source.stat().st_size, mime=mime)
    return './editorial/files/' + quote(name, safe='/')

catalog = read('catalogo-consolidado.json')
resources = read('recursos-integracao.json')['resources']
complements = read('complementos/catalogo.json')
sources = read('fontes-licencas.json')
links = {}
for line in (root / 'verificacao-externa.tsv').read_text().splitlines():
    status, url, *_ = line.split('\t')
    links[url] = int(status)
approved = read('curadoria/integracao-aprovada.json')
for entry in approved['modules']:
    catalog['modules'].append(entry)
    sources['sources'].extend(dict(moduleUid=entry['uid'], **source) for source in entry['sources'])
catalog.update(materials=len(catalog['modules']), pending=[], version=3)
assert catalog['materials'] == 89
assert len({item['uid'] for item in catalog['modules']}) == 89
resources = [r for r in resources if r['id'] != 'PEND-A03-PDF'] + approved['resources']
links.update(approved['checks'])
obmep = 'https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=2'
local_option = next(r for r in resources if r['id'] == 'R003')
local_option.update(fallbackUrl=obmep, fallbackNote='Módulo de conjuntos do Portal da Matemática OBMEP.')
links[obmep] = 200
for resource in resources:
    status = links.get(resource.get('canonicalUrl'))
    if status not in (None, 200):
        resource['activatable'] = False
        resource['accessState'] = 'acesso_nao_confirmado'

for item in complements['items']:
    if item['group'] not in ('D', 'H'):
        continue
    detail = item['details']
    status = links.get(item.get('source'))
    resource = next(r for r in resources if r['id'] == 'CMP-' + item['uid'].replace(':','-'))
    resource.update(kind='filme' if item['group']=='H' else 'episódio',
                    credit=detail.get('producer'), durationLabel=detail.get('duration'),
                    purpose=detail['description'], accessNote=detail['access'],
                    activatable=status==200, accessCheck={'httpStatus':status,'checkedOn':'2026-12-06'})
    if item['uid'] == 'escuta:D05':
        resource['fallbackUrl'] = detail['related'][0][1]
        resource['fallbackNote'] = 'Episódio complementar sobre Canudos, com 31 min.'
for r in resources:
    if r.get('path'):
        r['assetUrl'] = promote_asset(r['path'])
        if r.get('sha256'):
            assert assets[r['path']]['sha256'] == r['sha256'], r['path']
    elif r.get('fallbackUrl') and links.get(r['fallbackUrl']) != 200:
        r['fallbackUnconfirmed'] = True
by_uid = collections.defaultdict(list)
for r in resources:
    for uid in r['moduleUids']:
        by_uid[uid].append(r)
source_index = collections.defaultdict(list)
for source in sources['sources']:
    source_index[source.get('moduleUid')].append(source)

allowed = set('a abbr article aside audio b blockquote br caption code dd del details div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img kbd li mark ol p pre s samp section small span strong sub summary sup table tbody td th thead tr u ul video'.split())
attributes = set('alt aria-label colspan controls height href id lang loading loop muted playsinline poster preload role rowspan scope src start title type width'.split())
remote_image = {'https://upload.wikimedia.org/wikipedia/commons/a/ae/Frans_Post_002.jpg': 'complementos/assets/H01-Frans-Post.jpg'}
broken = []

def relative(name, url):
    try:
        return ((root / name).parent / unquote(urlsplit(url).path)).resolve().relative_to(root).as_posix()
    except ValueError:
        return None

def render(name):
    parsed = subprocess.run(['node', '-e', "const {marked}=require('marked'); process.stdout.write(marked.parse(require('fs').readFileSync(0,'utf8')));"],
                            input=(root / name).read_text(), text=True, capture_output=True, check=True).stdout
    tree = html.fragment_fromstring(parsed, create_parent='section')
    for node in list(tree.iterdescendants()):
        if not isinstance(node.tag, str) or node.tag not in allowed:
            node.drop_tree() if hasattr(node, 'drop_tree') else node.getparent().remove(node)
            continue
        for key, value in list(node.attrib.items()):
            if key not in attributes:
                del node.attrib[key]
                continue
            if key not in ('src', 'href', 'poster'):
                continue
            url = urlsplit(value)
            if url.scheme in ('https', 'http') and not url.username:
                if key == 'href':
                    node.set('target', '_blank')
                    node.set('rel', 'noopener noreferrer')
                    if links.get(value, 200) != 200:
                        node.addnext(html.Element('small'))
                        node.getnext().text = ' [acesso não confirmado]'
                else:
                    remote_path = remote_image.get(value) or (next(iter(remote_image.values())) if value.endswith('/Frans_Post_002.jpg') else None)
                    if remote_path:
                        node.set(key, promote_asset(remote_path))
                    else:
                        broken.append((name, value, 'mídia externa não reproduzida'))
                        if node.tag == 'img':
                            alternative = html.Element('a', href=value, target='_blank', rel='noopener noreferrer')
                            alternative.text = 'Imagem na fonte · ' + node.get('alt', 'referência visual')
                            alternative.tail = node.tail
                            node.getparent().replace(node, alternative)
                        else:
                            del node.attrib[key]
                continue
            if value.startswith('#') and key == 'href':
                continue
            path = None if url.scheme or url.netloc else relative(name, value)
            if path and (root / path).is_file():
                if Path(path).suffix.lower() in {'.pdf','.jpg','.jpeg','.png','.svg','.webp','.gif','.html','.mp4','.wav','.mp3'}:
                    node.set(key, promote_asset(path))
                else:
                    node.set(key, copy_source(path))
            else:
                broken.append((name, value, 'alvo local não encontrado'))
                del node.attrib[key]
        if node.tag == 'img':
            node.set('loading', 'lazy')
            node.set('crossorigin', 'anonymous')
            if node.get('src') is None:
                label = html.Element('small')
                label.text = ('Imagem indisponível · ' + (node.get('alt') or 'consulte a referência na aula'))
                label.tail = node.tail
                node.getparent().replace(node, label)
        if node.tag == 'h1':
            node.tag = 'h2'
        if node.tag == 'table':
            parent = node.getparent()
            wrapper = html.Element('div', {'class':'table-scroll', 'tabindex':'0', 'role':'region', 'aria-label':'Tabela da aula'})
            parent.replace(node, wrapper)
            wrapper.append(node)
    return html.tostring(tree, encoding='unicode')

def english_questions(item, markup):
    """Expose the existing self-checks as practice and spaced review items."""
    session = None
    count = 0
    questions = []
    for node in html.fromstring(markup):
        match = re.search(r'\bSessão ([123])\b', node.text_content()) if node.tag == 'h2' else None
        if match:
            session = match[1]
            count = 0
        elif node.tag == 'h2':
            session = None
        if not session or node.tag != 'details':
            continue
        previous = node.getprevious()
        explanation = ' '.join(child.text_content().strip() for child in node if child.tag != 'summary')
        if previous is None or previous.tag != 'p' or not explanation:
            continue
        count += 1
        questions.append(dict(id=f"{item['id']}.{session}-ED{count:02}", prompt=previous.text_content().strip(),
                              modelAnswer=explanation, difficulty='base', reviewSection='Sessão '+session))
    return questions

index = []
for item in catalog['modules']:
    uid = item['uid']
    rendered = {}
    for field in ('markdown','supplementalGuide'):
        if item.get(field):
            rendered[field] = render(item[field])
            copy_source(item[field])
    for attachment in item.get('assets', []):
        name = attachment.get('path') or attachment.get('file')
        resolved = relative(item['markdown'], '../' + name) if name else None
        if resolved and (root / resolved).is_file():
            attachment['assetUrl'] = promote_asset(resolved)
    for field in ('visual','originalPdf'):
        if item.get(field) and (root / item[field]).is_file():
            item[field+'Url'] = promote_asset(item[field])
    if uid.startswith('ingles:') and not item.get('questions'):
        item['questions'] = english_questions(item, rendered['markdown'])
        assert len(item['questions']) >= 6, uid
    if uid.startswith('ingles:'):
        for question in item['questions']:
            code = re.match(re.escape(item['id']) + r'\.([123])-', question['id'])
            question['session'] = int(code[1] if code else question['reviewSection'])
    info = {k:item[k] for k in ('uid','id','title','category','minutesEstimate','lot','officialTopic') if k in item}
    details = dict(item, html=rendered['markdown'], supplementalHtml=rendered.get('supplementalGuide'),
                   references=source_index[uid], media=by_uid[uid])
    write('items/' + uid.replace(':','/') + '.json', details)
    index.append(info)
guides = {'C':'literatura','D':'escuta','G':'cultura','H':'cinema','M':'missoes'}
for group, path in guides.items():
    name = 'complementos/' + path + '.md'
    write('guides/' + group + '.json', {'html':render(name),'source':copy_source(name)})
for item in complements['items']:
    write('items/' + item['uid'].replace(':','/') + '.json',
          dict(item, category=complements['groups'][item['group']], media=by_uid[item['uid']]))
    index.append(dict(uid=item['uid'],id=item['id'],title=item['title'],category=complements['groups'][item['group']],group=item['group']))
write('guides/biblia.json', {'html':render('complementos/biblia.md'), 'source':copy_source('complementos/biblia.md')})
write('index.json',{'version':3,'coreCount':89,'items':index})
write('catalog.json', catalog)
write('resources.json', {'resources':resources})
write('sources.json', sources)
source_media = read('midias.json')
source_media['media'] = [r for r in source_media['media'] if not r.get('candidate')]
write('media-editorial.json', source_media)
write('calendar.json', read('temporada-59-dias.json'))
write('exam.json', read('simulado-cpor.json'))
for name in ['simulado-cpor.md','matriz-cpor.md','verificacao-externa.tsv','relatorio-critico.md','checksums-pdfs.txt']:
    copy_source(name)
write('assets.json', {'assets':sorted(assets.values(), key=lambda a:a['path'])})
write('audit.json', {'brokenInline':sorted(set(broken)), 'externalUnconfirmed':sorted(url for url,status in links.items() if status != 200),
                     'externalDocumented':len(links), 'mediaUnconfirmed': [r['id'] for r in resources if not r.get('activatable')]})
print(json.dumps({'core':len(catalog['modules']), 'complements':len(complements['items']), 'resources':len(resources),
                  'assets':len(assets), 'missingOrExternalInline':len(set(broken))}))
