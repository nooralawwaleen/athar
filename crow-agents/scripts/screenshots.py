import json, subprocess, os, time, glob, sys

BUNDLE = 'app.crowagents.game'
SCREENS = 'menu menu-ar maps settings rooftop garden station rooftop-aim garden-aim'.split()
LOG = open('screenshot-log.txt', 'w')

def log(*a):
    msg = ' '.join(str(x) for x in a)
    print(msg, flush=True)
    LOG.write(msg + '\n'); LOG.flush()

def run(cmd, timeout=120):
    try:
        r = subprocess.run(cmd, timeout=timeout, capture_output=True, text=True)
        log('$', ' '.join(cmd), '->', r.returncode, (r.stdout + r.stderr).strip()[:400])
        return r
    except Exception as e:
        log('$', ' '.join(cmd), 'EXC', e)
        return None

apps = glob.glob('build/**/CrowAgents.app', recursive=True)
app = os.path.abspath(apps[0]) if apps else ''
log('APP', app)
if not app:
    sys.exit(1)

# Inventory: runtimes + devices (diagnostics first — run #5 failed silently).
run(['xcrun', 'simctl', 'list', 'runtimes'], 60)
data = json.loads(subprocess.check_output(
    ['xcrun', 'simctl', 'list', 'devices', 'available', '-j']))
by_kind = {'iPhone': [], 'iPad': []}
for runtime, items in data['devices'].items():
    if 'iOS' not in runtime:
        continue
    for d in items:
        if not d.get('isAvailable'):
            continue
        for kind in by_kind:
            if d['name'].startswith(kind):
                by_kind[kind].append((runtime, d))
for kind, lst in by_kind.items():
    # Prefer mainstream models, newest runtime last in list order.
    lst.sort(key=lambda rd: (0 if any(m in rd[1]['name'] for m in
              ('iPhone 16', 'iPhone 15', 'iPad Pro', 'iPad Air')) else 1))
    log(kind, 'candidates', [(d['name'], rt) for rt, d in lst])

def ensure_device(kind):
    """Return (udid, name) for a booted simulator with the app installed."""
    for runtime, d in by_kind[kind][:4]:
        udid, name = d['udid'], d['name']
        log('TRY', kind, name, udid, runtime)
        run(['xcrun', 'simctl', 'boot', udid], 120)
        r = run(['xcrun', 'simctl', 'bootstatus', udid, '-b'], 240)
        if r is None or r.returncode != 0:
            run(['xcrun', 'simctl', 'shutdown', udid], 60)
            continue
        r = run(['xcrun', 'simctl', 'install', udid, app], 300)
        if r is not None and r.returncode == 0:
            return udid, name
        run(['xcrun', 'simctl', 'shutdown', udid], 60)
    # No usable pre-made device: create one from newest runtime + type.
    try:
        types = json.loads(subprocess.check_output(
            ['xcrun', 'simctl', 'list', 'devicetypes', '-j']))['devicetypes']
        runtimes = json.loads(subprocess.check_output(
            ['xcrun', 'simctl', 'list', 'runtimes', '-j']))['runtimes']
        ios = [r for r in runtimes if r.get('isAvailable') and 'iOS' in r['name']]
        dtype = [t for t in types if t['name'].startswith(kind)]
        if ios and dtype:
            r = run(['xcrun', 'simctl', 'create', f'CrowShot-{kind}',
                     dtype[-1]['identifier'], ios[-1]['identifier']], 120)
            if r is not None and r.returncode == 0:
                udid = r.stdout.strip().splitlines()[-1].strip()
                run(['xcrun', 'simctl', 'boot', udid], 120)
                run(['xcrun', 'simctl', 'bootstatus', udid, '-b'], 240)
                r = run(['xcrun', 'simctl', 'install', udid, app], 300)
                if r is not None and r.returncode == 0:
                    return udid, f'CrowShot-{kind}'
    except Exception as e:
        log('create fallback failed', e)
    return None, None

def maybe_rotate(path):
    """App is landscape-only; if the framebuffer came out portrait, rotate."""
    try:
        out = subprocess.check_output(
            ['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', path], text=True)
        dims = {}
        for line in out.splitlines():
            if 'pixel' in line and ':' in line:
                k, v = line.rsplit(':', 1)
                dims[k.strip()] = int(v)
        w, h = dims.get('pixelWidth', 0), dims.get('pixelHeight', 0)
        log('SHOT', path, w, 'x', h, os.path.getsize(path))
        if h > w:
            run(['sips', '-r', '270', path], 60)
    except Exception as e:
        log('rotate check failed', path, e)

ok = {}
for kind in ('iPhone', 'iPad'):
    udid, name = ensure_device(kind)
    if not udid:
        log('NO DEVICE', kind)
        ok[kind] = 0
        continue
    safe = name.replace(' ', '-').replace('(', '').replace(')', '')
    count = 0
    for screen in SCREENS:
        path = f'screenshot-{safe}-{screen}.png'
        # r36 produced black frames (scene not yet rendered / app died to
        # the home screen) that were accepted as-is. A real frame of this
        # game is >300 KB; anything smaller is black/HUD-only, so relaunch
        # and reshoot instead of publishing it.
        for shot_try in range(3):
            run(['xcrun', 'simctl', 'terminate', udid, BUNDLE], 30)
            r = run(['xcrun', 'simctl', 'launch', udid, BUNDLE,
                     '-crowScreen', screen], 60)
            if r is None or r.returncode != 0:
                continue
            time.sleep(13 if screen not in ('menu', 'menu-ar', 'maps', 'settings') else 10)
            r = run(['xcrun', 'simctl', 'io', udid, 'screenshot', path], 90)
            if (r is not None and r.returncode == 0 and os.path.exists(path)
                    and os.path.getsize(path) > 300000):
                maybe_rotate(path)
                count += 1
                break
            log('RETRY-SHOT', screen, shot_try,
                os.path.getsize(path) if os.path.exists(path) else -1)
            time.sleep(4)
    ok[kind] = count
    run(['xcrun', 'simctl', 'shutdown', udid], 60)

log('RESULT', ok)
LOG.close()
# Succeed only if both form factors produced the menu shot at minimum.
sys.exit(0 if ok.get('iPhone', 0) >= 1 and ok.get('iPad', 0) >= 1 else 1)
