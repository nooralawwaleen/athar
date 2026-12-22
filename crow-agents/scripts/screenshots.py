import json, subprocess, os, time, glob

BUNDLE = 'app.crowagents.game'
SCREENS = 'menu maps settings rooftop garden station'.split()

data = json.loads(subprocess.check_output(['xcrun', 'simctl', 'list', 'devices', 'available', '-j']))
devs = []
for runtime, items in data['devices'].items():
    if 'iOS' not in runtime:
        continue
    for d in items:
        if d.get('isAvailable'):
            devs.append(d)
picks = []
for kind in ('iPhone', 'iPad'):
    m = [d for d in devs if d['name'].startswith(kind)]
    if m:
        picks.append(m[-1])
print('PICKS', [(d['name'], d['udid']) for d in picks], flush=True)
apps = glob.glob('build/**/CrowAgents.app', recursive=True)
app = os.path.abspath(apps[0]) if apps else ''
print('APP', app, flush=True)
assert app, 'CrowAgents.app not found under build/'

for d in picks:
    udid = d['udid']
    name = d['name'].replace(' ', '-').replace('(', '').replace(')', '')
    subprocess.run(['xcrun', 'simctl', 'boot', udid], timeout=120)
    subprocess.run(['xcrun', 'simctl', 'bootstatus', udid, '-b'], timeout=180)
    r = subprocess.run(['xcrun', 'simctl', 'install', udid, app], timeout=300)
    print('INSTALL', r.returncode, flush=True)
    assert r.returncode == 0
    for screen in SCREENS:
        try:
            subprocess.run(['xcrun', 'simctl', 'terminate', udid, BUNDLE], timeout=30)
        except Exception as e:
            print('terminate skipped', e, flush=True)
        print(screen, subprocess.run(
            ['xcrun', 'simctl', 'launch', udid, BUNDLE, '-crowScreen', screen],
            timeout=60).returncode, flush=True)
        time.sleep(8 if screen in ('rooftop', 'garden', 'station') else 5)
        for attempt in range(3):
            try:
                subprocess.run(['xcrun', 'simctl', 'io', udid, 'screenshot',
                                f'screenshot-{name}-{screen}.png'], timeout=90)
                break
            except Exception as e:
                print('screenshot retry', screen, e, flush=True)
                time.sleep(5)
    subprocess.run(['xcrun', 'simctl', 'shutdown', udid], timeout=60)
print('SCREENSHOTS DONE', flush=True)
