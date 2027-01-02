"""
A copy of the project to work in, so a game that is being played does not reload at every edit.

    python tools/workcopy.py make <folder> [port]   copies the project (uncommitted work too) and sets up its own dev server
    python tools/workcopy.py list                   run inside the copy: what somebody changed in the project, and what would go over
    python tools/workcopy.py sync                   run inside the copy: the same, then copies it over and moves the mark

`list` and `sync` compare the project with the last sync (the git tag `synced` in the copy). Whatever changed there since then is
somebody else's work: `sync` stops and names it. Look at each file, bring that work into the copy, and only then add `--anyway`.
Nothing is ever deleted in the project, and nothing is committed there.
"""
import io
import os
import subprocess
import sys
import tarfile

CONFIGS = {
    'vite.qa.config.ts': """import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config';
export default mergeConfig(base, defineConfig({ cacheDir: './.vite-qa', server: { port: PORT, strictPort: true } }));
""",
    'playwright.qa.config.ts': """import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests', timeout: 60_000, fullyParallel: true, use: { channel: 'chromium', baseURL: 'http://localhost:PORT', viewport: { width: 1280, height: 800 } } });
""",
}
# Only for the copy. They never go over
OWN = {*CONFIGS, '.workcopy'}
EXCLUDE = ['node_modules', '.vite-qa', '.workcopy', 'qa-*', *CONFIGS]


def git(*args, cwd='.'):
    done = subprocess.run(['git', *args], cwd=cwd, capture_output=True)
    if done.returncode:
        sys.exit(done.stderr.decode('utf-8', 'replace'))
    return done.stdout


def files(cwd='.'):
    return [f for f in git('ls-files', '-co', '--exclude-standard', '-z', cwd=cwd).decode('utf-8').split('\0') if f and os.path.isfile(os.path.join(cwd, f))]


def read(path):
    with open(path, 'rb') as f:
        return f.read()


def write(path, data):
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    with open(path, 'wb') as f:
        f.write(data)


plain = lambda data: data.replace(b'\r\n', b'\n')


def make(target, port):
    here = os.getcwd()
    if os.path.exists(target) and os.listdir(target):
        sys.exit(f'{target} is not empty')
    for f in files():
        write(os.path.join(target, f), read(f))
    for name, text in CONFIGS.items():
        write(os.path.join(target, name), text.replace('PORT', port).encode())
    write(os.path.join(target, '.workcopy'), here.encode('utf-8'))
    subprocess.run(['cmd', '/c', 'mklink', '/J', os.path.join(os.path.abspath(target), 'node_modules'), os.path.join(here, 'node_modules')], check=True, capture_output=True)
    git('init', '-q', cwd=target)
    write(os.path.join(target, '.git', 'info', 'exclude'), '\n'.join(EXCLUDE).encode())
    git('config', 'core.autocrlf', 'false', cwd=target)
    git('add', '-A', cwd=target)
    git('-c', 'user.name=work copy', '-c', 'user.email=copy@localhost', 'commit', '-qm', 'As it was in the project', cwd=target)
    git('tag', 'synced', cwd=target)
    print(f'Ready. In {target}: npx vite --config vite.qa.config.ts   (http://localhost:{port})')
    print('When done, take the link away before deleting the folder: cmd /c rmdir <folder>\\node_modules')


def sync(go, anyway):
    if not os.path.exists('.workcopy'):
        sys.exit('Run this inside a work copy')
    project = read('.workcopy').decode('utf-8')
    there = lambda f: os.path.join(project, f)
    # All at once: asking git for one file at a time takes minutes
    with tarfile.open(fileobj=io.BytesIO(git('archive', '--format=tar', 'synced'))) as tar:
        marked = {m.name: tar.extractfile(m).read() for m in tar if m.isfile()}
    foreign = []
    for f in sorted({*marked, *files(project)}):
        old = plain(marked[f]) if f in marked else None
        new = plain(read(there(f))) if os.path.isfile(there(f)) else None
        mine = plain(read(f)) if os.path.isfile(f) else None
        if old != new and mine != new and f not in OWN:
            foreign.append(f)
    for f in foreign:
        print('changed in the project since the last sync:', f)
    over = []
    for f in files():
        if f in OWN:
            continue
        data, old = read(f), read(there(f)) if os.path.exists(there(f)) else None
        if old is not None and plain(old) == plain(data):
            continue
        if old is not None and b'\0' not in data:
            data = plain(data).replace(b'\n', b'\r\n') if b'\r\n' in old else plain(data)
        over.append((f, old is not None, data))
        print('M' if old is not None else 'A', f)
    gone = [f for f in marked if f not in OWN and not os.path.exists(f) and os.path.exists(there(f))]
    for f in gone:
        print('deleted in the copy, still in the project (left alone):', f)
    if not go:
        return
    if foreign and not anyway:
        sys.exit('Stopped: look at the files changed in the project first')
    # New files first, so the running game never asks for one that is not there yet
    for f, _, data in sorted(over, key=lambda t: t[1]):
        write(there(f), data)
    git('add', '-A')
    if git('status', '--porcelain'):
        git('-c', 'user.name=work copy', '-c', 'user.email=copy@localhost', 'commit', '-qm', 'Synced')
    git('tag', '-f', 'synced')
    print(f'{len(over)} files copied. Now run typecheck and the tests in the project')


what = sys.argv[1] if len(sys.argv) > 1 else ''
if what == 'make' and len(sys.argv) > 2:
    make(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '5287')
elif what in ('list', 'sync'):
    sync(what == 'sync', '--anyway' in sys.argv)
else:
    print(__doc__)
