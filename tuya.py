"""Tuya Cloud client for the Desk Deck — Smart Life devices via tinytuya.Cloud.

Usage:
  tuya.py                      -> refresh ops/smartlife.json (devices + online + status)
  tuya.py --cmd <id> <code> <value>   -> send a command (value: true/false/number/string/JSON)
  tuya.py --dps <id>           -> dump DP specs for a device
  tuya.py --devices            -> list raw devices

Creds come from the master .env (TUYA_CLIENT_ID / TUYA_CLIENT_SECRET /
TUYA_API_ENDPOINT). tinytuya.Cloud apiRegion='eu' -> openapi.tuyaeu.com.
"""
import json, sys, pathlib, datetime
import tinytuya

ROOT = pathlib.Path(__file__).resolve().parent
OPS = ROOT / 'ops'
OPS.mkdir(exist_ok=True)
ENV_FILE = pathlib.Path(r'C:\Users\eng_a\OneDrive - KAIZEN ACADEMY PTY LTD\Automation Workspace\.env')

env = {}
for line in ENV_FILE.read_text(encoding='utf8').split('\n'):
    t = line.strip()
    if t and not t.startswith('#') and '=' in t:
        k, v = t.split('=', 1)
        env[k] = v.strip('"').strip("'")


def cloud():
    return tinytuya.Cloud(
        apiRegion='eu',
        apiKey=env['TUYA_CLIENT_ID'],
        apiSecret=env['TUYA_CLIENT_SECRET'],
        apiDeviceID='')


def parse_value(v):
    if v is None:
        return True
    try:
        return json.loads(v)
    except Exception:
        return v


KEEP = ('switch', 'mode', 'status', 'temp', 'humid', 'battery', 'power_go', 'pause',
        'motion', 'pir', 'illumin', 'clean_', 'suction', 'electricity_left', 'alarm',
        'child_lock', 'light_mode', 'bright', 'colour', 'color')
DROP = ('cur_', '_coe', 'countdown', 'add_ele', 'voltage', 'electric_', 'power_coe')


def interesting(code):
    if any(code.startswith(d) or d in code for d in DROP):
        return False
    return any(k in code for k in KEEP)


def snapshot():
    c = cloud()
    devs = c.getdevices()
    items, online = [], 0
    for d in devs:
        is_on = not d.get('sub')  # subs are virtual IR endpoints — no live DP state
        vals, switch = [], None
        try:
            st = c.getstatus(d['id']) or []
            if isinstance(st, dict):
                st = st.get('result') or []
            got = False
            for s in st:
                code = s.get('code', s.get('dpId', '?'))
                v = s.get('value', s.get('v'))
                if not interesting(code):
                    continue
                got = True
                if switch is None and code.startswith('switch') and isinstance(v, bool):
                    switch = v
                if isinstance(v, bool):
                    vals.append(f"{code}={'on' if v else 'off'}")
                elif v not in (None, ''):
                    vals.append(f"{code}={v}")
            is_on = got or (not d.get('sub') and is_on)
        except Exception:
            pass
        if is_on:
            online += 1
        items.append({
            'id': d.get('id') or d.get('devId'),
            'name': (d.get('name') or d.get('category') or 'device')[:28],
            'category': d.get('category', ''),
            'sub': bool(d.get('sub')),
            'online': is_on,
            'switch': switch,
            'status': ' · '.join(vals[:5]),
        })
    items.sort(key=lambda x: (not x['online'], x['name']))
    out = {
        'label': 'Smart Life',
        'updated': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
        'summary': f'{online}/{len(devs)} online',
        'items': items,
    }
    (OPS / 'smartlife.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"smartlife: {len(items)} devices ({online} online)")


if __name__ == '__main__':
    args = sys.argv[1:]
    c = cloud()
    if args and args[0] == '--cmd':
        dev_id, code = args[1], args[2]
        value = parse_value(args[3]) if len(args) > 3 else True
        r = c.sendcommand(dev_id, {'commands': [{'code': code, 'value': value}]})
        print(json.dumps(r, ensure_ascii=False)[:500])
    elif args and args[0] == '--toggle':
        dev_id = args[1]
        want = args[2] if len(args) > 2 else 'switch_1'
        st = c.getstatus(dev_id) or []
        if isinstance(st, dict):
            st = st.get('result') or []
        cur = None
        for s in st:
            if s.get('code') == want or (want == 'auto' and str(s.get('code', '')).startswith('switch')):
                cur = s.get('value')
                if want == 'auto':
                    break
        if cur is None:
            # fall back to any switch_* DP
            for s in st:
                if str(s.get('code', '')).startswith('switch') and isinstance(s.get('value'), bool):
                    cur, want = s['value'], s['code']
                    break
        if cur is None:
            print(json.dumps({'ok': False, 'error': 'no switch DP found'}))
            sys.exit(1)
        new = not bool(cur)
        r = c.sendcommand(dev_id, {'commands': [{'code': want, 'value': new}]})
        print(json.dumps({'ok': True, 'code': want, 'was': cur, 'now': new, 'result': r}, ensure_ascii=False)[:500])
    elif args and args[0] == '--dps':
        for dp in (c.getdps(args[1]) or []):
            print(json.dumps(dp, ensure_ascii=False))
    elif args and args[0] == '--devices':
        print(json.dumps(c.getdevices(), ensure_ascii=False, indent=1)[:6000])
    else:
        snapshot()
