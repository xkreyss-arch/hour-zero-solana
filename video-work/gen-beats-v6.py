#!/usr/bin/env python3
"""Generate ElevenLabs narration beats 2-9 (Magellan voice), poll, download to remotion/public/audio/."""
import json, os, re, subprocess, sys, time, urllib.request

WORK = os.path.expanduser('~/workspace/long-tail-hackathon/video-work')
TMPDIR = os.path.join(WORK, 'tmp')
FLOW = 'C0zdFMSzuehHq9OxSWOZ'
VOICE = 'CJlEMfhTiz6ruIfdcWB8'
CLI = '/opt/hatch/bin/elevenlabs-connector-cli'
env = dict(os.environ, TMPDIR=TMPDIR)

def beats():
    text = open(os.path.join(WORK, 'NARRATION_V6.md')).read()
    # split on "## Beat N — ..."
    parts = re.split(r'## Beat (\d+) —[^\n]*\n', text)
    # parts: ['', '1', 'text1', '2', 'text2', ...]
    out = {}
    for i in range(1, len(parts), 2):
        n = int(parts[i])
        body = ' '.join(l.strip() for l in parts[i+1].splitlines() if l.strip())
        out[n] = body
    return out

def cli(args, outfile):
    cmd = [CLI] + args + ['--json-output-file', outfile]
    # 1200s: connector approval cards can take >180s to be approved
    # (12 Dec retry: approval granted at ~290s, after a 180s timeout
    # had already killed the CLI before the request was sent).
    r = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=1200)
    if r.returncode != 0:
        raise RuntimeError(f"CLI failed: {r.stdout[-500:]} {r.stderr[-500:]}")
    return json.load(open(outfile))

def gen_beat(n, prompt):
    print(f'--- beat {n} ({len(prompt)} chars) ---', flush=True)
    out = os.path.join(WORK, f'genv6-beat{n}.json')
    args = {'prompt': prompt, 'model_id': 'eleven_v4', 'voice_id': VOICE,
            'generations_count': 1, 'flow_id': FLOW,
            'context': f'Beat {n} narration for the Hour Zero demo video (Magellan documentary voice).'}
    d = cli(['creative_generate_speech', '--arguments-json', json.dumps(args)], out)
    sc = d['structuredContent']
    sessions = sc['session_ids']
    print('sessions', sessions, flush=True)
    # poll
    for attempt in range(20):
        time.sleep(6)
        st = os.path.join(WORK, f'statusv6-beat{n}.json')
        d2 = cli(['creative_get_flow_run_status', '--arguments-json',
                  json.dumps({'flow_id': FLOW, 'session_ids': sessions,
                              'context': f'Check beat {n} narration status.'})], st)
        sc2 = d2['structuredContent']
        if sc2.get('has_failures'):
            raise RuntimeError(f"beat {n} failed: {json.dumps(sc2)[:800]}")
        if sc2.get('all_completed'):
            gens = sc2['generations']
            g = gens[0]
            url = g['content_url']
            dur = g['duration_secs']
            dest = os.path.join(WORK, 'audio-v6', f'beat{n}.mp3')
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=120) as resp, open(dest, 'wb') as f:
                f.write(resp.read())
            print(f'beat {n} OK: {dur}s, {os.path.getsize(dest)} bytes -> {dest}', flush=True)
            return dur
        print(f'beat {n} poll {attempt}: not done', flush=True)
    raise RuntimeError(f'beat {n} timed out polling')

if __name__ == '__main__':
    b = beats()
    print({k: len(v) for k, v in b.items()}, flush=True)
    results = {}
    for n in [int(x) for x in sys.argv[1:]] or [3,5,6,7,8,9]:
        results[n] = gen_beat(n, b[n])
    print('ALL DONE', results, flush=True)
    json.dump(results, open(os.path.join(WORK, 'beat-durations-v6.json'), 'w'))
