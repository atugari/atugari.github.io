"""Weekly editorial link check. In a checkout run:
python scripts/quiz-sources.py --scan --report /tmp/quiz-review.json
Review and commit only game-quiz/source-status.json. Scanning requires requests.
Publication is offline and only reads the reviewed results.
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from html import escape
import json
from pathlib import Path
import re
import time
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
STATUS = 'source-status.json'
JST = timezone(timedelta(hours=9))
PREFIX = 'window.QUESTIONS = '
MISSING = {404, 410}


def questions(folder):
    text = (folder / 'questions.js').read_text(encoding='utf-8')
    records = json.JSONDecoder().raw_decode(text.split(PREFIX, 1)[1])[0]
    ids = {q['id'] for q in records}
    if not records or len(ids) != len(records) or any(not re.fullmatch(r'[a-z0-9_-]{1,80}', k) for k in ids):
        raise ValueError('Invalid quiz IDs')
    return records


def refs(q):
    return [q['source'], *q.get('additionalSources', [])]


def inventory(bank):
    items = defaultdict(list)
    for q in bank:
        for i, ref in enumerate(refs(q), 1):
            items[ref['url']].append([q['id'], i])
    return items


def checked_url(url):
    p = urlsplit(url)
    # Editorial input is restricted to public HTTPS sites. Do not follow
    # redirects with credentials, address literals, local names or custom ports.
    # Some publishers include the default HTTPS port in Location.
    host = p.netloc.lower().removesuffix(':443')
    if (p.scheme != 'https' or not re.fullmatch(r'(?:[a-z0-9-]+\.)+[a-z]{2,63}', host)
            or host.endswith(('.internal', '.local', '.localhost', '.test'))):
        raise ValueError('Unexpected target')
    return p.hostname


def fetch(url):
    import requests
    target = url
    try:
        for _ in range(6):
            checked_url(target)
            with requests.get(target, stream=True, allow_redirects=False, timeout=(8, 20),
                              headers={'User-Agent': 'PareAsobi editorial link check (+https://pareasobi.com/contact.html)'}) as response:
                code = response.status_code
                if code in (301, 302, 303, 307, 308) and response.headers.get('Location'):
                    target = urljoin(target, response.headers['Location'])
                    continue
                note = ''
                if code == 200:
                    if len(urlsplit(url).path) > 12 and len(urlsplit(target).path.strip('/')) < 4:
                        note = 'redirect to home'
                    if 'html' in response.headers.get('Content-Type', '').lower():
                        sample = next(response.iter_content(chunk_size=32768), b'').decode('utf-8', 'replace')
                        if re.search(r'<title[^>]*>[^<]*(?:\b404\b|not found|ページが見つかりません|access denied|just a moment)', sample, re.I):
                            note = 'check page title'
                return code, note
    except (requests.RequestException, ValueError, UnicodeError) as e:
        return 0, type(e).__name__
    return 0, 'redirect limit'


def scan_series(queue):
    # One request per host at a time. Do not keep contacting a throttled host.
    out = {}
    throttled = False
    for n, url in enumerate(queue):
        if throttled:
            out[url] = (0, 'host throttled')
            continue
        if n:
            time.sleep(1.25)
        out[url] = fetch(url)
        throttled = out[url][0] == 429
    return out


def scan_many(urls):
    queues = defaultdict(list)
    for url in urls:
        queues[checked_url(url)].append(url)
    data = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        jobs = [pool.submit(scan_series, group) for group in sorted(queues.values(), key=len, reverse=True)]
        for job in as_completed(jobs):
            data.update(job.result())
            print(f'{len(data)}/{len(urls)}', flush=True)
    return data


def transition(prev, day, first, repeat=None):
    code, note = first
    state = dict(prev)
    state['checked'] = day
    state['result'] = 'review'
    if code in MISSING and repeat and repeat[0] in MISSING:
        state.update(result='missing', paused=True)
    elif (code == 200 and not note) or (code in MISSING and repeat == (200, '')):
        state = {'checked': day, 'result': 'ok', 'lastOk': day}
    # Includes 403, 429, server errors, ambiguous titles and timeouts.
    # Never break a good link or restore a paused link solely on this evidence.
    return state


def scan(folder, report):
    bank = questions(folder)
    items = inventory(bank)
    for i, url in enumerate(policy_urls(folder), 1):
        items[url].append(['about.html', i])
    store = folder / STATUS
    old = json.loads(store.read_text(encoding='utf-8')) if store.exists() else {}
    bases = sorted({url.split('#')[0] for url in items})
    results = scan_many(bases)
    again = [u for u, (code, _) in results.items() if code in MISSING]
    if again:
        time.sleep(60)
    confirmed = scan_many(again)
    day = datetime.now(JST).date().isoformat()
    entries, issues = {}, []
    for url, places in sorted(items.items()):
        key = url.split('#')[0]
        code, note = results[key]
        prev = old.get(url, {})
        state = transition(prev, day, results[key], confirmed.get(key))
        entries[url] = state
        if state['result'] != 'ok' or prev.get('paused') or key in confirmed:
            issues.append(dict(url=url, questions=places, http=code, note=note, repeat=confirmed.get(key),
                               before=prev, now=state))
    counts = Counter(s['result'] for s in entries.values())
    summary = dict(questions=len(bank), citations=sum(map(len, items.values())), urls=len(items),
                   requests=len(bases), results=dict(counts))
    print(json.dumps(summary, ensure_ascii=False))
    report.write_text(json.dumps(dict(summary=summary, review=issues), indent=2, ensure_ascii=False), encoding='utf-8')
    if counts['ok'] < len(items) * 0.65 or counts['missing'] > max(10, len(items)*0.04):
        raise SystemExit('Abnormal scan. Status file left unchanged. Inspect the report.')
    tmp = store.with_suffix('.tmp')
    tmp.write_text(json.dumps(entries, ensure_ascii=False, sort_keys=True, indent=2)+'\n', encoding='utf-8')
    tmp.replace(store)


def policy_urls(folder):
    # Includes the music credits and licence references outside the question bank.
    return re.findall(r'<a href="(https://[^"]+)"', (folder / 'about.html').read_text(encoding='utf-8'))


def describe(ref, entry):
    host = checked_url(ref['url']).removeprefix('www.')
    publisher = {
        'nintendo.co.jp': '任天堂', 'nintendo.com': 'Nintendo', 'sega.jp': 'セガ',
        'playstation.com': 'PlayStation', 'blog.ja.playstation.com': 'PlayStation.Blog',
        'blog.playstation.com': 'PlayStation.Blog', 'apps.apple.com': 'App Store',
        'play.google.com': 'Google Play', 'store.steampowered.com': 'Steam',
        'game.watch.impress.co.jp': 'GAME Watch', 'news.xbox.com': 'Xbox Wire',
        'ja.wikipedia.org': 'ウィキペディア', 'en.wikipedia.org': 'Wikipedia',
        'konami.com': 'KONAMI', 'bandainamcoent.co.jp': 'バンダイナムコエンターテインメント',
        'jp.square-enix.com': 'スクウェア・エニックス', 'capcom.co.jp': 'カプコン',
        'snk-corp.co.jp': 'SNK', 'game.capcom.com': 'カプコン', 'help.ea.com': 'EAヘルプ',
    }.get(host)
    text = ['掲載先　' + (f'{publisher}（{host}）' if publisher else host)]
    if entry.get('lastOk'):
        text.append('リンク応答確認　' + entry['lastOk'])
    if entry.get('manualHold') and entry.get('paused') and entry.get('result')=='review':
        text.append('資料への接続を確認できないため、資料名と確認箇所を掲載しています。')
    elif entry.get('paused'):
        text.append('リンク先のページが見つからないため、資料名のみ掲載しています。')
    elif entry.get('result') == 'review':
        text.append('自動点検で確認できず（' + entry['checked'] + '）')
    return '　·　'.join(text)


def enrich(ref, states):
    state = states.get(ref['url'], {})
    ref['linkInfo'] = describe(ref, state)
    ref['paused'] = bool(state.get('paused'))


def source_html(ref, key, index):
    label = '出典' if index == 1 else '補足資料'
    title = escape(ref['title'])
    if ref['paused']:
        return (f'<div class="cite"><span>{label}</span><strong>{title}</strong>'
                f'<small>確認する箇所：{escape(ref["locator"])}</small>'
                f'<small class="link-info">{escape(ref["linkInfo"])}</small>'
                f'<a class="report-source" href="/contact.html#quiz={key}&amp;ref={index}&amp;review=1" '
                f'target="_blank" rel="noopener noreferrer" aria-label="{label}について連絡（別タブ）">資料について連絡</a></div>')
    else:
        title = f'<a href="{escape(ref["url"])}" rel="noopener noreferrer" target="_blank">{title}</a>'
    return (f'<div class="cite"><span>{label}</span>{title}'
            f'<small>確認する箇所：{escape(ref["locator"])}</small>'
            f'<small class="link-info">{escape(ref["linkInfo"])}</small>'
            f'<a class="report-source" href="/contact.html#quiz={key}&amp;ref={index}" '
            f'target="_blank" rel="noopener noreferrer" aria-label="{label}のリンク切れを報告（別タブ）">リンク切れを報告</a></div>')


def publish(root):
    """Refresh static HTML and play data together. No runtime request to remote sources."""
    folder = root / 'game-quiz'
    states = json.loads((folder / STATUS).read_text(encoding='utf-8'))
    bank = questions(folder)
    pending = {q['id']: q for q in bank}
    for q in bank:
        for ref in refs(q):
            enrich(ref, states)

    def article(m):
        key, category = m.groups()
        q = pending.pop(key)
        citations = ''.join(source_html(r, key, i) for i, r in enumerate(refs(q), 1))
        answer = q['options'][q['answer']]
        return (f'<article class="qrow" id="{key}"><h3>{escape(q["question"])}</h3>{category}'
                f'<p><b>答え：{escape(answer)}</b></p><p>{escape(q["explanation"])}</p>{citations}</article>')

    library = folder / 'library.html'
    updated = re.sub(r'<article class="qrow" id="([a-z0-9_-]+)"><h3>.*?</h3>(<p class="qmeta">.*?</p>).*?</article>',
                     article, library.read_text(encoding='utf-8'), flags=re.S)
    if pending:
        raise ValueError(f'Question IDs missing from the library: {list(pending)[:5]}')
    library.write_text(updated, encoding='utf-8')
    js = folder / 'questions.js'
    data = js.read_text(encoding='utf-8').split(PREFIX, 1)[0] + PREFIX
    js.write_text(data + json.dumps(bank, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')

    def credit(m):
        url, text = m.groups()
        if states.get(url, {}).get('paused'):
            return f'<span>{text}（リンク確認中）</span>'
        return m.group(0)

    about = folder / 'about.html'
    content = re.sub(r'<a href="(https://[^"]+)"[^>]*>([^<]+)</a>', credit, about.read_text(encoding='utf-8'))
    about.write_text(content, encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scan', action='store_true', required=True)
    parser.add_argument('--report', type=Path, required=True)
    args = parser.parse_args()
    scan(ROOT / 'game-quiz', args.report)
