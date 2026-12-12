#!/usr/bin/env python3
"""Generate v9 conversational narration beats (TrevorT), poll, download to audio-v9/."""
import json, os, re, subprocess, sys, time, urllib.request
WORK = os.path.expanduser('~/workspace/long-tail-hackathon/video-work')
FLOW = 'O35jDpYDQurbAFjqXCXe'
VOICE = '69SAlwj2jajrSXUGnYAA'  # TrevorT - natural conversational, not an announcer
CLI = '/opt/hatch/bin/elevenlabs-connector-cli'
env = dict(os.environ, TMPDIR=os.path.join(WORK, 'tmp'))

def beats():
    text = open(os.path.join(WORK, 'NARRATION_V9_CONVERSATIONAL.md')).read().split('# ---')[0]
    parts = re.split(r'## Beat (\d+) —[^\n]*\n', text)
    out = {}
    for i in range(1, len(parts), 2):
        out[int(parts[i])] = ' '.join(l.strip() for l in parts[i+1].splitlines() if l.strip())
    return out

def cli(args, outfile):
    r = subprocess.run([CLI] + args + ['--json-output-file', outfile], env=env,
                       capture_output=True, text=True, timeout=1200)
    if r.returncode != 0:
        raise RuntimeError(f"CLI failed: {r.stdout[-500:]} {r.stderr[-500:]}")
    return json.load(open(outfile))

def poll_and_download(n, sessions):
    for attempt in range(30):
        time.sleep(6)
        d = cli(['creative_get_flow_run_status', '--arguments-json',
                 json.dumps({'flow_id': FLOW, 'session_ids': sessions,
                             'context': f'Check beat {n} v9 narration status.'})],
                os.path.join(WORK, f'statusv9-beat{n}.json'))
        sc = d['structuredContent']
        if sc.get('has_failures'):
            raise RuntimeError(f"beat {n} failed: {json.dumps(sc)[:1000]}")
        if sc.get('all_completed'):
            g = sc['generations'][0]
            dest = os.path.join(WORK, 'audio-v9', f'beat{n}.mp3')
            req = urllib.request.Request(g['content_url'], headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=120) as resp, open(dest, 'wb') as f:
                f.write(resp.read())
            print(f"beat {n} OK: {g.get('duration_secs')}s {os.path.getsize(dest)}B -> {dest}", flush=True)
            return g.get('duration_secs')
        print(f'beat {n} poll {attempt}: not done', flush=True)
    raise RuntimeError(f'beat {n} polling timeout')

def gen_beat(n, prompt):
    print(f'--- beat {n} ({len(prompt)} chars) ---', flush=True)
    args = {'prompt': prompt, 'model_id': 'eleven_v4', 'voice_id': VOICE,
            'generations_count': 1, 'flow_id': FLOW,
            'context': f'Beat {n} of conversational re-narration of Hour Zero demo video (natural voice, less AI-sounding, user request).'}
    d = cli(['creative_generate_speech', '--arguments-json', json.dumps(args)],
            os.path.join(WORK, f'genv9-beat{n}.json'))
    sc = d['structuredContent']
    print('credit_costs', sc.get('results'), flush=True)
    return poll_and_download(n, sc['session_ids'])

if __name__ == '__main__':
    b = beats()
    results = {}
    for n in [int(x) for x in sys.argv[1:]]:
        if n == 1:
            results[1] = poll_and_download(1, ['Fbkh1MvHG2hBSZ6WdQsl'])
        else:
            results[n] = gen_beat(n, b[n])
    print('ALL DONE', results, flush=True)
    json.dump(results, open(os.path.join(WORK, 'beat-durations-v9.json'), 'w'))
