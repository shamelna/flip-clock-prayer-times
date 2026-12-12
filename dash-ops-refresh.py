"""Desk Deck ops producers — writes ops/kit.json, ops/teachable.json, ops/linkedin.json.
Run manually or via server.js (OPS_REFRESH_MS interval). Loads the master .env by
path only; never prints secret values.
"""
import json, os, sys, subprocess, urllib.request, urllib.parse, datetime, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
OPS = ROOT / 'ops'
ENV_FILE = pathlib.Path(r'C:\Users\eng_a\OneDrive - KAIZEN ACADEMY PTY LTD\Automation Workspace\.env')

env = {}
for line in ENV_FILE.read_text(encoding='utf8').split('\n'):
    t = line.strip()
    if t and not t.startswith('#') and '=' in t:
        k, v = t.split('=', 1)
        env[k] = v.strip('"').strip("'")

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}
def get(url, headers=None):
    h = dict(UA); h.update(headers or {})
    req = urllib.request.Request(url, headers=h)
    return json.loads(urllib.request.urlopen(req, timeout=20).read())

def write(name, label, items, extra=None):
    d = {'label': label, 'updated': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'), 'items': items}
    if extra: d.update(extra)
    (OPS / f'{name}.json').write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{name}: {len(items)} items')

# ---------- Kit (v4, X-Kit-Api-Key) ----------
def kit():
    h = {'X-Kit-Api-Key': env['KIT_API_KEY']}
    items = []
    # subscriber total — paginate counting
    total, cursor, pages = 0, None, 0
    while pages < 40:
        u = 'https://api.kit.com/v4/subscribers?per_page=500' + (f'&after={cursor}' if cursor else '')
        j = get(u, h)
        subs = j.get('subscribers', [])
        total += len(subs)
        pag = j.get('pagination', {})
        if not pag.get('has_next_page'): break
        cursor = pag.get('end_cursor'); pages += 1
    items.append({'name': 'Subscribers', 'value': total})
    # last broadcasts open/click rates
    try:
        j = get('https://api.kit.com/v4/broadcasts?per_page=4', h)
        for b in j.get('broadcasts', [])[:4]:
            st = (get(f"https://api.kit.com/v4/broadcasts/{b['id']}/stats", h).get('broadcast') or {}).get('stats', {})
            name = (b.get('subject') or 'broadcast')[:26]
            orate = round(st.get('open_rate') or 0, 1)
            recips = st.get('recipients')
            items.append({'name': name, 'value': f"{orate}% opens{(' / ' + str(recips)) if recips else ''}", 'pct': min(100, orate)})
    except Exception as e:
        items.append({'name': 'broadcast stats', 'value': 'err'})
    write('kit', 'Kit — audience', items)

# ---------- Teachable (apiKey header) ----------
def teachable():
    h = {'apiKey': env['TEACHABLE_API_KEY']}
    items, total = [], 0
    j = get('https://developers.teachable.com/v1/courses?per=50', h)
    for c in j.get('courses', []):
        e = get(f"https://developers.teachable.com/v1/courses/{c['id']}/enrollments?per=1", h)
        n = (e.get('meta') or {}).get('total', 0)
        total += n
        items.append({'name': c.get('name', 'course')[:30], 'value': n})
    items.insert(0, {'name': 'Total enrollments', 'value': total})
    write('teachable', 'Teachable — enrollments', items)

# ---------- LinkedIn org stats (Bearer + org URNs) ----------
def linkedin():
    tok = env['LINKEDIN_ACCESS_TOKEN']
    obtained = int(env.get('LINKEDIN_TOKEN_OBTAINED_AT') or 0)
    expires = int(env.get('LINKEDIN_TOKEN_EXPIRES_IN') or 0)
    if obtained and expires and datetime.datetime.now().timestamp() > obtained + expires:
        write('linkedin', 'LinkedIn — pages', [{'name': 'token expired', 'value': 're-auth'}])
        return
    h = {'Authorization': f'Bearer {tok}', 'X-Restli-Protocol-Version': '2.0.0'}
    items = []
    for key, label in (('LINKEDIN_ORG_KME', 'KME'), ('LINKEDIN_ORG_KA', 'KA'), ('LINKEDIN_ORG_AR', 'AhmedR')):
        urn = env.get(key) or ''
        if not urn: continue
        if not urn.startswith('urn:'): urn = f'urn:li:organization:{urn}'
        try:
            j = get('https://api.linkedin.com/v2/organizationalEntityShareStatistics'
                    f'?q=organizationalEntity&organizationalEntity={urllib.parse.quote(urn)}', h)
            st = ((j.get('elements') or [{}])[0].get('totalShareStatistics') or {})
            imp = st.get('impressionCount', 0); eng = st.get('engagement', 0)
            items.append({'name': f'{label} impressions', 'value': imp})
            items.append({'name': f'{label} engagement', 'value': f"{eng*100:.1f}%", 'pct': min(100, eng*100)})
        except urllib.error.HTTPError as e:
            items.append({'name': label, 'value': f'HTTP {e.code}'})
        except Exception as e:
            items.append({'name': label, 'value': 'err'})
    write('linkedin', 'LinkedIn — pages', items)

# ---------- Smart Life (tuya.py via tinytuya.Cloud) ----------
def smartlife():
    subprocess.run([sys.executable, '-X', 'utf8', str(ROOT / 'tuya.py')],
                   timeout=180, check=False)

if __name__ == '__main__':
    OPS.mkdir(exist_ok=True)
    which = sys.argv[1:] or ['kit', 'teachable', 'linkedin', 'smartlife']
    for w in which:
        try:
            {'kit': kit, 'teachable': teachable, 'linkedin': linkedin,
             'smartlife': smartlife}[w]()
        except Exception as e:
            write(w, w, [{'name': 'producer failed', 'value': str(e)[:40]}])
