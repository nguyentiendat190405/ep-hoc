#!/usr/bin/env python3
"""Kiểm tra và gộp gói tri thức Ép Học.
  python3 tools/pack_tool.py validate <thư mục>
  python3 tools/pack_tool.py bundle <thư mục> [out.json]
"""
import json, re, sys, os

FILES = ['objectives', 'lessons', 'items', 'rubrics', 'assessments', 'sources']
TYPES = ['vocab', 'phrase', 'zh', 'template', 'mcq', 'listen_qa', 'fallacy', 'write_wp', 'write_email', 'write_essay', 'speaking', 'dialogue', 'prep']
NEED = {'vocab': ['w', 'vi'], 'phrase': ['en', 'vi'], 'zh': ['han', 'py', 'vi'], 'template': ['t'], 'mcq': ['q'], 'listen_qa': [],
        'fallacy': ['q', 'a', 'why'], 'write_wp': ['scene', 'model'], 'write_email': ['from', 'subject', 'body', 'task'],
        'write_essay': ['q'], 'speaking': ['kind', 'label'], 'dialogue': ['title'], 'prep': ['q']}

def read(d, name):
    recs, errs = [], []
    for ext in ('jsonl', 'json'):
        p = os.path.join(d, f'{name}.{ext}')
        if not os.path.exists(p): continue
        txt = open(p, encoding='utf-8-sig').read()
        if ext == 'jsonl':
            for i, line in enumerate(txt.splitlines(), 1):
                t = line.strip()
                if not t or t.startswith('//'): continue
                try: recs.append(json.loads(t))
                except Exception as e: errs.append(f'{name}.jsonl: dòng {i} không hợp lệ ({e})')
        else:
            try:
                o = json.loads(txt)
                recs += o if isinstance(o, list) else o.get('records', [])
            except Exception as e: errs.append(f'{name}.json: {e}')
    return recs, errs

def validate(d):
    E, W = [], []
    mp = os.path.join(d, 'manifest.json')
    if not os.path.exists(mp): return ['Thiếu manifest.json'], [], {}, {}
    try: m = json.load(open(mp, encoding='utf-8'))
    except Exception as e: return [f'manifest.json không hợp lệ: {e}'], [], {}, {}
    if not re.match(r'^[a-z0-9][a-z0-9_-]{1,40}$', m.get('packId', '')): E.append('packId không hợp lệ')
    if m.get('packId') == 'core': E.append('packId "core" dành riêng')
    if not m.get('title'): E.append('thiếu title')
    if not re.match(r'^\d+(\.\d+){0,2}([-+][\w.]+)?$', str(m.get('version', ''))): E.append('version cần dạng 1.0.0')
    if m.get('schemaVersion') != 1: E.append('schemaVersion phải là 1')
    if not m.get('standardId'): W.append('chưa có standardId')
    if not m.get('license'): W.append('chưa có license')
    data = {}
    for n in FILES:
        data[n], errs = read(d, n); E += errs
    ids = {}
    for n in FILES:
        seen = set()
        for r in data[n]:
            i = r.get('id')
            if not i: E.append(f'{n}: bản ghi thiếu id')
            elif i in seen: E.append(f'{n}: id trùng {i}')
            seen.add(i)
        ids[n] = seen
    for it in data['items']:
        t, i = it.get('type'), it.get('id')
        if t not in TYPES: E.append(f'items: {i} loại "{t}" chưa hỗ trợ'); continue
        for f in NEED[t]:
            if it.get(f) in (None, ''): E.append(f'items: {i} ({t}) thiếu "{f}"')
        if t == 'mcq':
            o = it.get('o')
            if not (isinstance(o, list) and 2 <= len(o) <= 6): E.append(f'items: {i} "o" cần 2–6 đáp án')
            elif not (isinstance(it.get('a'), int) and 0 <= it['a'] < len(o)): E.append(f'items: {i} "a" ngoài phạm vi')
        if t == 'listen_qa':
            if not it.get('audio') and not it.get('q'): E.append(f'items: {i} cần q hoặc audio')
            o = it.get('o')
            if not (isinstance(o, list) and len(o) == 3): E.append(f'items: {i} "o" cần đúng 3 đáp án')
            elif it.get('a') not in (0, 1, 2): E.append(f'items: {i} "a" phải 0/1/2')
        if t == 'write_wp' and not (isinstance(it.get('words'), list) and len(it['words']) == 2): E.append(f'items: {i} "words" cần 2 từ')
        if t == 'speaking':
            if it.get('kind') not in ('RA', 'DP', 'QA', 'INFO', 'OP', 'OTHER'): E.append(f'items: {i} kind không hợp lệ')
            if not it.get('steps'): E.append(f'items: {i} thiếu steps')
        if t == 'dialogue':
            for k, turn in enumerate(it.get('turns') or []):
                if turn.get('free'):
                    if not turn['free'].get('prompt') or not turn['free'].get('facts'): E.append(f'items: {i} turns[{k}].free thiếu prompt/facts')
                elif not (isinstance(turn.get('o'), list) and len(turn['o']) >= 2): E.append(f'items: {i} turns[{k}] cần "o" ≥ 2 lựa chọn')
            if not it.get('turns'): E.append(f'items: {i} turns rỗng')
        for o in it.get('objectives', []):
            if '/' not in o and o not in ids['objectives']: W.append(f'items: {i} trỏ tới chuẩn "{o}" chưa có trong gói')
        if it.get('source') and it['source'] not in ids['sources']: W.append(f'items: {i} trỏ tới nguồn "{it["source"]}" chưa có')
        for k in ('audio', 'image'):
            if it.get(k) and not os.path.exists(os.path.join(d, it[k])): W.append(f'items: {i} thiếu tệp {it[k]}')
    for r in data['rubrics']:
        if not r.get('criteria'): E.append(f'rubrics: {r.get("id")} cần criteria')
    for a in data['assessments']:
        for s in a.get('sections', []):
            for x in s.get('itemIds', []):
                if '/' not in x and x not in ids['items']: W.append(f'assessments: {a.get("id")} trỏ tới câu "{x}" không có trong gói')
    unrev = [it for it in data['items'] if not it.get('reviewed', m.get('reviewed'))]
    if unrev: W.append(f'{len(unrev)} câu chưa reviewed')
    return E, W, m, data

def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ('validate', 'bundle'): print(__doc__); sys.exit(2)
    cmd, d = sys.argv[1], sys.argv[2]
    E, W, m, data = validate(d)
    for w in W: print('CẢNH BÁO:', w)
    for e in E: print('LỖI:', e)
    if E: print(f'\n{len(E)} lỗi. Gói chưa dùng được.'); sys.exit(1)
    print(f'OK · {m["packId"]} v{m["version"]} · {len(data["items"])} câu')
    if cmd == 'bundle':
        out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(d, f'{m["packId"]}.bundle.json')
        json.dump({'manifest': m, **{k: v for k, v in data.items() if v}}, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
        print('Đã ghi', out)

if __name__ == '__main__': main()
