#!/usr/bin/env python3
"""Build runtime learning blocks from the approved Central editorial bundle."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
from unicodedata import normalize
from urllib.parse import parse_qs, unquote, urlsplit

from lxml import html


ROOT = Path(__file__).resolve().parents[1] / 'editorial'
MODELS = {
    'cpor': 'lesson', 'dossies': 'dossier', 'ingles': 'language',
    'artigos': 'article', 'habilidades': 'workshop', 'literatura': 'article',
    'escuta': 'podcast', 'cultura': 'challenge', 'cinema': 'film', 'missoes': 'challenge'
}
PROMPT_NUMBER = re.compile(r'^(?:(?:questão|exercício)\s+)?\d+\s*[.):–-]\s*', re.I)
OPTION = re.compile(r'(?:^|(?<=\s))([A-D])[.)]\s+')
SESSION = re.compile(r'^Sessão\s+([123])\b', re.I)
REVIEW = re.compile(r'^(?:Retome a|Rever|Revisar) seção (.+?)(?: em caso de dúvida)?\.$', re.I)
EXTRA_ID = re.compile(r'^([A-Z0-9-]+-S\d+)\s*·\s*(.+)$')
VIDEO_ID = re.compile(r'[A-Za-z0-9_-]{11}')
# Exact section headings in the reviewed material. The generator verifies that each exists.
MEDIA_SECTIONS = {
    'R003': ('cpor:M01', '3. Operações e diagramas de Venn'),
    'R010': ('cpor:G06', '3. Fatores: por que os elementos variam'),
    'R011': ('cpor:G06', '6. Brasil: diversidade climática'),
    'R032': ('cpor:H07', '5. Uma saca entre fazenda, ferrovia e cais'),
    'R033': ('cpor:M07', '3. Prismas: abrir as faces, repetir as camadas'),
    'R034': ('cpor:M07', '4. Pirâmides: a área encolhe ao subir'),
    'R035': ('cpor:G05', '1. Faça uma leitura em três passagens'),
    'R036': ('cpor:P07', '4. Hífen — primeiro reconheça como a palavra foi formada'),
    'R037': ('dossies:B07', '4. Manchester: a memória torna o programa parte do trabalho da máquina'),
    'R040': ('habilidades:F02', '1. Preparar o lugar e escolher como praticar')
}
# An external link or a watch page returning 200 is not evidence of embed permission.
APPROVED_YOUTUBE = set()


def canonical(text):
    return ' '.join(normalize('NFKC', text).casefold().split())


def comparison(text):
    return re.sub(r'[\s.·:;()—–]+', '', canonical(text))


def text_of(node):
    return ' '.join(node.text_content().split())


def prompt_key(text):
    return canonical(PROMPT_NUMBER.sub('', text))


def serialise(node):
    return html.tostring(node, encoding='unicode', with_tail=True)


def make_block(kind, name, value, session=None):
    result = {'type': kind, name: value}
    if session is not None:
        result['session'] = session
    return result


def option_rows(nodes):
    """Parse the exact source options, including adjacent paragraphs or list rows."""
    raw = ' '.join(text_of(n) for n in nodes)
    markers = list(OPTION.finditer(raw))
    expected = 'ABCD'[:len(markers)]
    if len(markers) < 2 or ''.join(m[1] for m in markers) != expected or markers[0].start() != 0:
        return []
    bounds = [m.start() for m in markers[1:]] + [len(raw)]
    return [raw[m.end():end].strip() for m, end in zip(markers, bounds)]


def locate_question(nodes, details_at, by_prompt):
    for index in range(details_at - 1, max(-1, details_at - 6), -1):
        candidate = nodes[index]
        if candidate.tag not in {'h3', 'h4', 'p', 'ul', 'ol'}:
            break
        question = by_prompt.get(prompt_key(text_of(candidate)))
        if question is None:
            continue
        options = question.get('options')
        if options:
            actual = option_rows(nodes[index + 1:details_at])
            if list(map(comparison, actual)) != list(map(comparison, options)):
                continue
        elif index + 1 != details_at:
            continue
        return index, question
    return None, None


def resolution_parts(details):
    return [text_of(child) for child in details if child.tag != 'summary' and text_of(child)]


def extract_extra(uid, nodes, details_at):
    """Convert only authored CPOR items with a printed ID and a verifiable worked answer."""
    if not uid.startswith('cpor:'):
        return None, None
    first = details_at - 1
    if nodes[first].tag in {'ul', 'ol'}:
        first -= 1
    if first < 1 or nodes[first].tag != 'p' or nodes[first - 1].tag != 'h3':
        return None, None
    authored = EXTRA_ID.fullmatch(text_of(nodes[first - 1]))
    if not authored or not authored[1].startswith(uid.split(':')[1] + '-S'):
        return None, None
    details = nodes[details_at]
    parts = resolution_parts(details)
    if len(parts) != 3 or any(child.attrib or len(child.xpath('.//a|.//img|.//table')) for child in details):
        return None, None
    item = {'id': authored[1], 'prompt': text_of(nodes[first]),
            'difficulty': authored[2], 'feedback': parts[1]}
    review = REVIEW.fullmatch(parts[2])
    if not review:
        return None, None
    item['reviewSection'] = review[1]
    options = option_rows(nodes[first + 1:details_at])
    if options:
        correct = OPTION.match(parts[0])
        if not correct:
            return None, None
        answer = ord(correct[1]) - ord('A')
        if answer >= len(options) or comparison(parts[0][correct.end():]) != comparison(options[answer]):
            return None, None
        item.update(type='multipla_escolha', options=options, answerIndex=answer)
    else:
        prefix = 'Resposta de referência. '
        if first + 1 != details_at or not parts[0].startswith(prefix):
            return None, None
        item.update(type='aberta', modelAnswer=parts[0][len(prefix):])
    return first - 1, item


def equivalent_resolution(question, details):
    """Require equivalent answer, feedback and review. Never discard non-text source material."""
    if details.xpath('.//a|.//img|.//video|.//audio|.//table'):
        return False
    parts = resolution_parts(details)
    content = comparison(' '.join(parts))
    if question.get('options'):
        answer = question['options'][question['answerIndex']]
    else:
        answer = question.get('modelAnswer', '')
    expected = [answer, question.get('feedback', '')]
    if not answer or any(comparison(value) not in content for value in expected):
        return False
    # Text-only wrappers and ordinary cross-reference sentences add no distinct feedback.
    for part in (*expected, 'Resposta de referência', 'Comentário'):
        if part:
            content = content.replace(comparison(part), '', 1)
    for part in parts:
        review = REVIEW.fullmatch(part)
        if review and canonical(review[1]) == canonical(question.get('reviewSection') or ''):
            content = content.replace(comparison(part), '', 1)
    return content in {'', 'a', 'b', 'c', 'd'}


def direct_resolution(details):
    details.tag = 'section'
    details.set('class', 'worked-solution')
    summary = details.find('summary')
    if summary is not None:
        title = re.sub(r'^(?:Ver |Conferir )', '', text_of(summary), flags=re.I)
        summary.clear(keep_tail=True)
        summary.tag = 'h4'
        summary.text = title[:1].upper() + title[1:]


def youtube_id(url):
    if not url:
        return None
    parts = urlsplit(url)
    if parts.scheme != 'https' or parts.username or parts.password:
        return None
    if parts.hostname == 'youtu.be':
        value = parts.path.strip('/')
    elif parts.hostname in {'youtube.com', 'www.youtube.com', 'm.youtube.com'} and parts.path == '/watch':
        ids = parse_qs(parts.query).get('v', [])
        value = ids[0] if len(ids) == 1 else ''
    else:
        return None
    return value if VIDEO_ID.fullmatch(value) else None


def with_embed(resource):
    resource = dict(resource)
    video = youtube_id(resource.get('canonicalUrl'))
    if video:
        resource['embed'] = {'provider': 'youtube', 'videoId': video,
                             'policy': 'allowed' if video in APPROVED_YOUTUBE else 'external-only'}
    return resource


def same_url(first, second):
    if not first or not second:
        return False
    return unquote(first).rstrip('/') == unquote(second).rstrip('/')


def resource_positions(uid, nodes, resources):
    """Attach resources to exact inline links or reviewed subject headings."""
    after = defaultdict(list)
    placements = {}
    for resource in resources:
        resource_id = resource['id']
        heading = MEDIA_SECTIONS.get(resource_id)
        if heading and heading[0] != uid:
            heading = None
        urls = [resource.get('assetUrl'), resource.get('canonicalUrl')]
        active_heading = None
        matched = None
        for index, node in enumerate(nodes):
            if node.tag == 'h2':
                active_heading = index
            if heading and node.tag == 'h2' and text_of(node) == heading[1]:
                matched = (index, index, 'seção editorial')
                break
            if heading:
                continue
            sources = node.xpath('descendant-or-self::*[@src]/@src')
            if resource['kind'] in {'mapa','diagrama'} and any(same_url(source, urls[0]) for source in sources):
                placements[resource_id] = {'position': 'imagem no texto',
                                           'heading': text_of(nodes[active_heading]) if active_heading is not None else None}
                break
            links = node.xpath('descendant-or-self::*[@href]/@href')
            if any(same_url(link, url) for link in sources + links for url in urls):
                matched = (index, active_heading, 'referência no texto')
                if any(same_url(source, urls[0]) for source in sources):
                    break
                # Prefer a native player over a later download link.
                if resource['kind'] not in {'video','audio'}:
                    break
        if heading and matched is None:
            raise ValueError('Seção de mídia não encontrada: ' + resource_id)
        if matched:
            index, anchor, position = matched
            placements[resource_id] = {'position': position, 'heading': text_of(nodes[anchor]) if anchor is not None else None}
            after[index].append(resource)
    return after, placements


def read_markup(item, markup):
    parsed = html.fragment_fromstring(markup, create_parent='div')
    if len(parsed) != 1 or parsed[0].tag != 'section' or (parsed.text or '').strip():
        raise ValueError('Estrutura HTML editorial desconhecida: ' + item['uid'])
    section = parsed[0]
    if (section.text or '').strip():
        raise ValueError('Texto fora dos blocos: ' + item['uid'])
    return list(section)


def markup_blocks(item, markup, resources, used, *, supplemental=False):
    nodes = read_markup(item, markup)
    questions = {prompt_key(q['prompt']): q for q in item.get('questions', [])}
    after, placements = resource_positions(item['uid'], nodes, resources)
    replacement = {}
    omissions = set()
    outcomes = Counter()
    extras = []
    for index, node in enumerate(nodes):
        if node.tag != 'details':
            continue
        first, question = locate_question(nodes, index, questions)
        equivalent = question and equivalent_resolution(question, node)
        authored = False
        if not question:
            first, question = extract_extra(item['uid'], nodes, index)
            authored = question is not None
        if question and (equivalent or authored) and not any(
                part in after or nodes[part].xpath('descendant-or-self::*[@src]|descendant-or-self::*[@href]')
                for part in range(first, index + 1)):
            replacement[first] = question
            omissions.update(range(first + 1, index + 1))
            if authored:
                extras.append(question)
                outcomes['exercícios extraídos da fonte'] += 1
            else:
                outcomes['gabaritos equivalentes substituídos'] += 1
            continue
        direct_resolution(node)
        outcomes['resoluções em texto direto'] += 1
    if any(node.tag == 'details' or node.xpath('.//details') for node in nodes):
        # Matched details are still in nodes until emitted. Nested disclosures need an explicit migration.
        if any(node.xpath('.//details') for node in nodes):
            raise ValueError('Detalhe HTML aninhado não migrado: ' + item['uid'])

    blocks = []
    chunk = []
    session = None

    def flush():
        if chunk:
            block = make_block('richText', 'html', '<section>' + ''.join(chunk) + '</section>', session)
            if supplemental:
                block['supplemental'] = True
            blocks.append(block)
            chunk.clear()

    for index, node in enumerate(nodes):
        if node.tag == 'h2' and item['uid'].startswith('ingles:'):
            match = SESSION.match(text_of(node))
            next_session = int(match[1]) if match else None
            if next_session != session:
                flush()
                session = next_session
        if index in replacement:
            flush()
            question = replacement[index]
            if question['id'] not in used:
                blocks.append(make_block('exercise', 'exercise', question, question.get('session', session)))
                used.add(question['id'])
        elif index not in omissions:
            source_players = node.xpath('./audio|./video') if node.tag == 'p' else []
            for player in source_players:
                if any(same_url(player.get('src'), resource.get('assetUrl')) for resource in after.get(index, [])):
                    player.drop_tree()
            if not source_players or text_of(node) or len(node):
                chunk.append(serialise(node))
        if index in after:
            flush()
            for resource in after[index]:
                blocks.append(make_block('resource', 'resource', resource, session))
    flush()
    return blocks, extras, outcomes, placements


def item_model(item):
    domain = item['uid'].split(':')[0]
    if domain == 'escuta' and (item.get('details', {}).get('kind') or '').startswith(('Videoaula', 'Vídeo')):
        return 'video'
    return MODELS[domain]


def complementary_copy(item):
    details = item.get('details') or {}
    resources = item['media']
    covered = {resource.get(key) for resource in resources
               for key in ('credit', 'purpose', 'accessNote', 'durationLabel')}
    covered.update((resource.get('details') or {}).get('year') for resource in resources)
    parts = []
    for value in (item.get('context'), details.get('description')):
        if value and value not in covered:
            parts.append('<p>' + escape(value) + '</p>')
    if item.get('evidence'):
        parts.append('<h2>Resultado da missão</h2><p>' + escape(item['evidence']) + '</p>')
    facts = [('Produção', 'producer'), ('Formato', 'kind'), ('Duração', 'duration'),
             ('Publicado em', 'published'), ('Ano', 'year'), ('Local', 'location'),
             ('Programação', 'when'), ('Acesso', 'access'), ('Conferência da fonte', 'checkedOn')]
    rows = [f'<dt>{label}</dt><dd>{escape(details[key])}</dd>' for label, key in facts
            if details.get(key) and details[key] not in covered]
    if rows:
        parts.append('<dl>' + ''.join(rows) + '</dl>')
    return make_block('richText', 'html', '<section>' + ''.join(parts) + '</section>') if parts else None


def complementary_references(item):
    links = [dict(title=label, url=url) for label, url in (item.get('details') or {}).get('related', [])]
    source = item.get('source')
    if source and not any(same_url(source, resource.get('canonicalUrl')) for resource in item['media']):
        links.insert(0, {'title': 'Referência original', 'url': source})
    return links


def migrate_item(item, source):
    result = {key: value for key, value in item.items() if key not in {'html', 'supplementalHtml', 'media'}}
    result.update(schemaVersion=1, model=item_model(item), media=[with_embed(row) for row in item['media']])
    result.setdefault('minutesEstimate', None)
    blocks, extra_questions, used, placements = [], [], set(), {}
    outcomes = Counter()
    if not item.get('html'):
        complementary = complementary_copy(result)
        if complementary:
            blocks.append(complementary)
    for field in ('html', 'supplementalHtml'):
        if not item.get(field):
            continue
        active_resources = [row for row in result['media'] if row['id'] not in placements]
        section, extras, counts, media = markup_blocks(
            item, item[field], active_resources, used, supplemental=field == 'supplementalHtml')
        blocks.extend(section)
        extra_questions.extend(extras)
        outcomes.update(counts)
        placements.update(media)
    for question in item.get('questions', []):
        if question['id'] not in used:
            blocks.append(make_block('exercise', 'exercise', question, question.get('session')))
            used.add(question['id'])
    for resource in result['media']:
        if resource['id'] in placements:
            continue
        block = make_block('resource', 'resource', resource)
        if resource['kind'] in {'publicacao_original', 'reportagem_original'}:
            blocks.insert(0, block)
            placement = 'publicação de origem'
        else:
            blocks.append(block)
            placement = 'recursos da ficha'
        placements[resource['id']] = {'position': placement, 'heading': None}
    references = {}
    for entry in [*(item.get('sources') or []), *(item.get('references') or []), *complementary_references(item)]:
        if entry.get('url'):
            references[entry['url']] = entry
    if references:
        blocks.append(make_block('references', 'entries', list(references.values())))
    if extra_questions:
        result['questions'] = [*item.get('questions', []), *extra_questions]
    if not blocks:
        raise ValueError('Ficha sem conteúdo: ' + item['uid'])
    result['blocks'] = blocks
    question_ids = [block['exercise']['id'] for block in blocks if block['type'] == 'exercise']
    expected = {question['id'] for question in result.get('questions', [])}
    if len(question_ids) != len(expected) or set(question_ids) != expected:
        raise ValueError('Questões ausentes ou repetidas: ' + item['uid'])
    checks = {
        'uid': item['uid'], 'title': item['title'], 'model': result['model'],
        'sourceSha256': sha256(source).hexdigest(),
        'originalQuestions': len(item.get('questions', [])), 'migratedQuestions': len(question_ids),
        'details': dict(outcomes), 'blocks': dict(Counter(block['type'] for block in blocks)),
        'media': [{'id': resource['id'], 'kind': resource['kind'], **placements[resource['id']],
                   **({'embed': resource['embed']} if 'embed' in resource else {})}
                  for resource in result['media']]
    }
    return result, checks


def json_text(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n'


def escape_cell(text):
    return str(text).replace('|', r'\|').replace('\n', ' ')


def matrix_text(audit):
    lines = [
        '# Matriz da migração do acervo',
        '',
        'A migração preserva os arquivos originais. As fichas registram os exercícios pelo ID do acervo e '
        'os casos extras com o ID impresso na fonte. As fichas sem texto editorial usam os dados fornecidos pela obra.',
        '',
        'Uma mídia sem seção inequívoca permanece nos recursos da ficha. A matriz JSON identifica o posicionamento '
        'de cada recurso, a política de incorporação e o SHA-256 do arquivo de origem.',
        '',
        '| Material | Modelo | Leitura | Questões origem → ficha | Resoluções equivalentes trocadas | Resoluções diretas | Recursos |',
        '|---|---|---:|---:|---:|---:|---:|'
    ]
    for row in audit['items']:
        cells = [row['uid'] + ' · ' + row['title'], row['model'],
                 row['blocks'].get('richText', 0),
                 f"{row['originalQuestions']} → {row['migratedQuestions']}",
                 row['details'].get('gabaritos equivalentes substituídos', 0),
                 row['details'].get('resoluções em texto direto', 0),
                 len(row['media'])]
        lines.append('| ' + ' | '.join(map(escape_cell, cells)) + ' |')
    lines.extend(['', '## Outros percursos', '',
                  '| Percurso | Verificação |', '|---|---|'])
    for row in audit['guides']:
        lines.append('| Guia ' + row['id'] + ' | HTML e referência de origem preservados, '
                     + str(row['details']) + ' detalhes retráteis. |')
    lines.append('| Simulado autoral CPOR | ' + str(audit['exam']['questions'])
                 + ' exercícios originais com ID, tópico e comentário de referência. |')
    return '\n'.join(lines) + '\n'


def collect():
    index = json.loads((ROOT / 'index.json').read_bytes())
    audit = {
        'schemaVersion': 1, 'items': [], 'guides': [],
        'embedVerification': {
            'provider': 'youtube', 'status': 'inconclusive', 'checkedOn': '2026-12-09',
            'reason': 'A consulta oEmbed não atravessou o proxy do ambiente de verificação. '
                      'A autorização de incorporação de cada vídeo continua sem confirmação.'
        }
    }
    index_out = {'schemaVersion': 1, 'coreCount': index['coreCount'], 'items': []}
    files = {}
    for meta in index['items']:
        name = 'items/' + meta['uid'].replace(':', '/') + '.json'
        source = (ROOT / name).read_bytes()
        item, entry = migrate_item(json.loads(source), source)
        files[name] = json_text(item)
        index_out['items'].append(dict(meta, model=item['model'], minutesEstimate=item['minutesEstimate']))
        audit['items'].append(entry)
    for path in sorted((ROOT / 'guides').glob('*.json')):
        source = path.read_bytes()
        guide = json.loads(source)
        parsed = html.fragment_fromstring(guide['html'], create_parent='div')
        count = len(parsed.xpath('.//details'))
        audit['guides'].append({'id': path.stem, 'sourceSha256': sha256(source).hexdigest(), 'details': count})
        if count:
            raise ValueError('O guia precisa de migração explícita: ' + path.stem)
    source = (ROOT / 'exam.json').read_bytes()
    exam = json.loads(source)
    uids = {item['uid'] for item in index['items']}
    if len(exam['questions']) != len({q['id'] for q in exam['questions']}) or any(
            not q['prompt'] or not q['modelAnswer'] or q['moduleUid'] not in uids for q in exam['questions']):
        raise ValueError('Inconsistência no simulado autoral')
    audit['exam'] = {'model': 'exam', 'questions': len(exam['questions']), 'sourceSha256': sha256(source).hexdigest()}
    files['index.json'] = json_text(index_out)
    files['audit.json'] = json_text(audit)
    files['audit.md'] = matrix_text(audit)
    return files, audit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail if committed output differs')
    args = parser.parse_args()
    files, audit = collect()
    output = ROOT / 'learning'
    if args.check:
        stale = [name for name, text in files.items()
                 if not (output / name).is_file() or (output / name).read_text() != text]
        stale.extend(sorted(path.relative_to(output).as_posix() for path in output.glob('items/*/*.json')
                            if path.relative_to(output).as_posix() not in files))
        if stale:
            parser.exit(1, 'Migração desatualizada: ' + ', '.join(stale) + '\n')
    else:
        for name, text in files.items():
            path = output / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)
    outcomes = Counter()
    for entry in audit['items']:
        outcomes.update(entry['details'])
    print(json_text({'items': len(audit['items']), 'guides': len(audit['guides']),
                     'exam': audit['exam']['questions'], 'details': outcomes}), end='')


if __name__ == '__main__':
    main()
