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

def app_alive(udid):
    # r40: iPad menu shots were the HOME SCREEN (app had exited) but
    # >300 KB, so the size check accepted them. Verify the process is
    # still running; if the probe itself fails, do not reject the shot.
    try:
        r = subprocess.run(['xcrun', 'simctl', 'spawn', udid,
                            'launchctl', 'list'],
                           timeout=30, capture_output=True, text=True)
        if r.returncode == 0 and r.stdout:
            alive = BUNDLE in r.stdout
            log('ALIVE', alive)
            return alive
    except Exception as e:
        log('alive check failed', e)
    return True

def frame_average(path):
    # Mean brightness via a sips BMP conversion (stdlib only). A black
    # HUD-only frame averages ~1; real frames average well above 20.
    bmp = path + '.bmp'
    try:
        subprocess.run(['sips', '-s', 'format', 'bmp', path, '--out', bmp],
                       timeout=60, capture_output=True)
        data = open(bmp, 'rb').read()
        offset = int.from_bytes(data[10:14], 'little')
        pixels = data[offset:]
        if not pixels:
            return -1
        # BMP is 32bpp BGRA: sampling raw bytes includes alpha=255 and
        # inflates a black frame to ~73 (r45 black iPhone menu passed).
        # Average only the B,G,R channels.
        bpp = int.from_bytes(data[28:30], 'little') // 8
        if bpp < 3:
            bpp = 3
        total = 0; count = 0
        step = max(1, (len(pixels) // bpp) // 60000)
        for i in range(0, len(pixels) - bpp + 1, bpp * step):
            total += pixels[i] + pixels[i + 1] + pixels[i + 2]
            count += 3
        return total / count if count else -1
    except Exception as e:
        log('average check failed', path, e)
        return -1
    finally:
        if os.path.exists(bmp):
            os.remove(bmp)

def frame_detail(path):
    # Stddev of brightness in the centre band. r53 iPhone menu shot the
    # bare sky-gradient fallback (SceneKit first frame not yet presented
    # after 19s on a cold simulator): bright (avg 159) but smooth
    # (centre stdev ~10) vs a real menu scene (stdev ~47, buildings and
    # flock). Brightness alone cannot tell them apart.
    bmp = path + '.bmp'
    try:
        subprocess.run(['sips', '-s', 'format', 'bmp', path, '--out', bmp],
                       timeout=60, capture_output=True)
        data = open(bmp, 'rb').read()
        offset = int.from_bytes(data[10:14], 'little')
        width = int.from_bytes(data[18:22], 'little', signed=True)
        height = abs(int.from_bytes(data[22:26], 'little', signed=True))
        bpp = int.from_bytes(data[28:30], 'little') // 8
        if bpp < 3 or width <= 0 or height <= 0:
            return -1
        row = width * bpp
        vals = []
        for y in range(height // 3, 2 * height // 3, 7):
            base = offset + y * row
            for x in range(width // 4, 3 * width // 4, 7):
                i = base + x * bpp
                if i + 2 < len(data):
                    vals.append((data[i] + data[i + 1] + data[i + 2]) / 3)
        if len(vals) < 100:
            return -1
        mean = sum(vals) / len(vals)
        return (sum((v - mean) ** 2 for v in vals) / len(vals)) ** 0.5
    except Exception as e:
        log('detail check failed', path, e)
        return -1
    finally:
        if os.path.exists(bmp):
            os.remove(bmp)

ok = {}
# iPad first: it is the slow/fragile form factor (r40 timed out on it
# after iPhone consumed most of the step budget).
for kind in ('iPad', 'iPhone'):
    udid, name = ensure_device(kind)
    if not udid:
        log('NO DEVICE', kind)
        ok[kind] = 0
        continue
    safe = name.replace(' ', '-').replace('(', '').replace(')', '')
    count = 0
    screens = (['menu', 'menu-ar', 'rooftop', 'garden', 'station',
                'rooftop-aim', 'garden-aim', 'maps', 'settings']
               if kind == 'iPad' else SCREENS)
    for screen in screens:
        path = f'screenshot-{safe}-{screen}.png'
        # r36 produced black frames (scene not yet rendered / app died to
        # the home screen) that were accepted as-is. A real frame of this
        # game is >300 KB; anything smaller is black/HUD-only, so relaunch
        # and reshoot instead of publishing it.
        for shot_try in range(4):
            # r50: terminate timed out and launch returned the SAME pid,
            # so iPhone menu-ar shot the still-running English menu.
            # --terminate-running-process forces a fresh process/args.
            run(['xcrun', 'simctl', 'terminate', udid, BUNDLE], 15)
            r = run(['xcrun', 'simctl', 'launch',
                     '--terminate-running-process', udid, BUNDLE,
                     '-crowScreen', screen], 60)
            if r is None or r.returncode != 0:
                continue
            base_wait = 16 if kind == 'iPad' else 13
            # Menu SceneKit can present late on a loaded runner (r45
            # iPhone menu was black at 10s); give it the longest wait.
            time.sleep(base_wait + 6 if screen in ('menu', 'menu-ar')
                       else base_wait if screen not in ('maps', 'settings')
                       else base_wait - 3)
            r = run(['xcrun', 'simctl', 'io', udid, 'screenshot', path], 90)
            size = os.path.getsize(path) if os.path.exists(path) else -1
            avg = frame_average(path) if size > 300000 else -1
            detail = (frame_detail(path)
                      if size > 300000 and screen in ('menu', 'menu-ar')
                      else -1)
            log('FRAME', screen, shot_try, size, 'avg', round(avg, 1),
                'detail', round(detail, 1))
            if (r is not None and r.returncode == 0 and size > 300000
                    and (avg < 0 or avg > 35)
                    and (detail < 0 or detail > 20)
                    and app_alive(udid)):
                maybe_rotate(path)
                count += 1
                break
            log('RETRY-SHOT', screen, shot_try, size)
            time.sleep(4)
    ok[kind] = count
    run(['xcrun', 'simctl', 'shutdown', udid], 60)

log('RESULT', ok)
LOG.close()
# Succeed only if both form factors produced the menu shot at minimum.
sys.exit(0 if ok.get('iPhone', 0) >= 1 and ok.get('iPad', 0) >= 1 else 1)
