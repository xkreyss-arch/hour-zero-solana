#!/usr/bin/env python3
"""Build remotion/src/beats-v6.json: durations from processed audio (ffprobe),
captions split into <=~11-word cues, word-proportional timing within beat."""
import json, os, re, subprocess
WORK = os.path.expanduser('~/workspace/long-tail-hackathon/video-work')
text = open(os.path.join(WORK, 'NARRATION_V6.md')).read()
parts = re.split(r'## Beat (\d+) —[^\n]*\n', text)
narration = {}
for i in range(1, len(parts), 2):
    narration[int(parts[i])] = ' '.join(l.strip() for l in parts[i+1].splitlines() if l.strip())

VISUALS = {
 1: dict(images=['v6-hero.png'], focus=[32,62], zoomTo=1.07,
         highlight=dict(x=4.5,y=36,w=91,h=15,label='4 of 489 · Δ1h +2.86pp · newborn 47.6% → 45.0%')),
 2: dict(images=['v6-hero.png','v6-chart.png'], switchFrac=0.5, focus=[50,42], zoomTo=1.06),
 3: dict(images=['v6-chart.png'], focus=[50,45], zoomTo=1.08,
         highlight=dict(x=8,y=18,w=84,h=58,label='five birth slices, labelled by actual age')),
 4: dict(images=['v6-followup.png'], focus=[50,55], zoomTo=1.07,
         highlight=dict(x=8,y=30,w=84,h=52,label='same 489 pools, re-checked ≈65 h later')),
 5: dict(images=['v6-replication.png','v6-hero.png'], switchFrac=0.52, focus=[68,68], zoomTo=1.07,
         highlight=dict(x=50.5,y=52,w=42,h=44,label='pooled +2.86pp — snapshot-level CI does not exclude 20pp')),
 6: dict(images=['v6-newborn.png'], focus=[50,72], zoomTo=1.08,
         highlight=dict(x=8,y=56,w=84,h=42,label='same 500 pools: 47.6% → 45.0%, paired −2.6pp')),
 7: dict(images=['v6-agegrid.png','v6-sensitivity.png'], switchFrac=0.42, focus=[50,50], zoomTo=1.07),
 8: dict(images=['v6-limits.png'], focus=[50,45], zoomTo=1.05,
         sequence=[f'v6-interact-{i:02d}.png' for i in range(10)], sequenceFrac=0.48),
 9: dict(images=['v6-hero.png'], focus=[50,40], zoomTo=1.05),
}

def dur(path):
    r = subprocess.run(['ffprobe','-v','error','-show_entries','format=duration',
                        '-of','csv=p=0',path], capture_output=True, text=True)
    return float(r.stdout.strip())

def cues(body, frames):
    # split into sentences, then chunk long sentences at clause boundaries
    sents = re.split(r'(?<=[.!?])\s+', body)
    chunks = []
    for s in sents:
        words = s.split()
        while len(words) > 12:
            # break near a comma/semicolon/dash around word 9-12
            cut = 11
            for j in range(12, 6, -1):
                if words[j-1].endswith((',', ';', '—')):
                    cut = j; break
            chunks.append(' '.join(words[:cut])); words = words[cut:]
        if words: chunks.append(' '.join(words))
    total_words = sum(len(c.split()) for c in chunks)
    out, pos = [], 0
    for i, c in enumerate(chunks):
        end = frames if i == len(chunks)-1 else pos + round(frames * len(c.split()) / total_words)
        out.append(dict(text=c, start=pos, end=end)); pos = end
    return out

beats = []
for n in range(1, 10):
    audio = f'beat{n}.mp3'
    secs = dur(os.path.join(WORK, 'remotion/public/audio', audio))
    frames = round(secs * 30)
    v = dict(VISUALS[n])
    if 'switchFrac' in v:
        v['switchFrame'] = round(frames * v.pop('switchFrac'))
    if 'sequenceFrac' in v:
        v['sequenceStart'] = round(frames * v.pop('sequenceFrac'))
    beats.append(dict(id=f'beat{n}', frames=frames, audioSecs=secs, audio=audio,
                      captions=cues(narration[n], frames), **v))
    print(n, secs, frames)
data = dict(beats=beats, endCardFrames=108)
json.dump(data, open(os.path.join(WORK, 'remotion/src/beats-v6.json'), 'w'), indent=1)
total = sum(b['frames'] for b in beats) + 108
print('total frames', total, 'secs', total/30)
