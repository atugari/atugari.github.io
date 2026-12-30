"""Share identical assets in the verified GitHub Pages output before upload."""

from collections import defaultdict
from hashlib import sha256
from json import JSONDecoder, loads
from pathlib import Path
import shutil
import sys


PAGES_LIMIT = 1_000_000_000
WADO_CLIENTS = ('wado.html', 'wado-play.js', 'wado-ui.js', 'wado-worker.js')
TRANSLATION_BASE = "new URL('./i18n/', document.currentScript.src)"


def public_path(root, path):
    return '/' + path.relative_to(root).as_posix()


def digest(path):
    return sha256(path.read_bytes()).digest()


def share_wado_files(root, notebooks):
    for name in ('wado-audit.tsv', 'wado-data.json'):
        by_content = defaultdict(list)
        for notebook in notebooks:
            asset = notebook / name
            if asset.is_file():
                by_content[digest(asset)].append(asset)
        for assets in by_content.values():
            # Keep the URL used by the most recent release in this group.
            canonical = assets[0]
            for copy in assets[1:]:
                changes = {}
                for filename in WADO_CLIENTS:
                    client = copy.parent / filename
                    if not client.is_file():
                        continue
                    text = client.read_text(encoding='utf-8')
                    if name in text:
                        changes[client] = text.replace(name, public_path(root, canonical))
                if not changes:
                    continue
                for client, text in changes.items():
                    client.write_text(text, encoding='utf-8')
                copy.unlink()


def share_translations(root, notebooks):
    by_content = defaultdict(list)
    for notebook in notebooks:
        translations = notebook / 'i18n'
        if not translations.is_dir():
            continue
        files = sorted(translations.iterdir())
        if files and all(file.is_file() and file.suffix == '.json' for file in files):
            fingerprint = tuple((file.name, digest(file)) for file in files)
            by_content[fingerprint].append(translations)
    for directories in by_content.values():
        canonical = directories[0]
        base = public_path(root, canonical) + '/'
        for copy in directories[1:]:
            loader = copy.parent / 'i18n-data.js'
            if not loader.is_file():
                continue
            text = loader.read_text(encoding='utf-8')
            if text.count(TRANSLATION_BASE) != 1:
                continue
            text = text.replace(TRANSLATION_BASE, f"new URL('{base}', document.currentScript.src)")
            loader.write_text(text, encoding='utf-8')
            shutil.rmtree(copy)


def share_notebook_audio(root, notebooks):
    by_content = defaultdict(list)
    for notebook in notebooks:
        audio = notebook.parent / 'audio'
        if not audio.is_dir():
            continue
        files = sorted(audio.iterdir())
        if files and all(file.is_file() for file in files):
            fingerprint = tuple((file.name, digest(file)) for file in files)
            by_content[fingerprint].append(audio)

    for directories in by_content.values():
        canonical = public_path(root, directories[0]) + '/'
        for copy in directories[1:]:
            former = public_path(root, copy) + '/'
            clients = [copy.parent / name for name in ('site-audio.js', 'shell/main.js')]
            if not all(client.is_file() for client in clients):
                continue
            changes = {client: client.read_text(encoding='utf-8') for client in clients}
            if not all(former in code for code in changes.values()):
                continue
            for client, code in changes.items():
                client.write_text(code.replace(former, canonical), encoding='utf-8')
            shutil.rmtree(copy)


def remove_puzzle_book_source_copies(root):
    # The browser players and print views use stock.js and answers.js.
    # Keep the editable JSON in Git, and only omit an identical pair's
    # non-runtime copy from the artifact.
    for name, assignment in (
        ('stock', 'var STOCK='),
        ('answers', 'window.PRINT_ANSWERS='),
    ):
        for source in (root / 'puzzle-books').glob(f'*/{name}.json'):
            script = source.with_suffix('.js')
            if not script.is_file():
                continue
            content = script.read_text(encoding='utf-8').strip()
            if not content.startswith(assignment):
                continue
            data, end = JSONDecoder().raw_decode(content[len(assignment):])
            if content[len(assignment) + end:].lstrip().startswith(';') and loads(
                source.read_text(encoding='utf-8')
            ) == data:
                source.unlink()


def size(root):
    return sum(file.stat().st_size for file in root.rglob('*') if file.is_file())


def main(root):
    releases = root / 'nanpure' / 'releases'
    notebooks = [
        release / 'notebook'
        for release in sorted(
            (p for p in releases.iterdir() if p.is_dir() and (p / 'notebook').is_dir()),
            key=lambda path: tuple(map(int, path.name.split('.'))),
            reverse=True,
        )
    ]
    before = size(root)
    share_wado_files(root, notebooks)
    share_translations(root, notebooks)
    share_notebook_audio(root, notebooks)
    remove_puzzle_book_source_copies(root)
    # Publish the Japanese edition after assembling the reusable game assets.
    from japanese_site import build
    build(root)
    after = size(root)
    print(f'Pages payload: {before:,} → {after:,} bytes (before archive overhead)')
    if after >= PAGES_LIMIT:
        raise SystemExit(f'Pages payload exceeds the {PAGES_LIMIT:,}-byte site limit.')


if __name__ == '__main__':
    main(Path(sys.argv[1]).resolve())
