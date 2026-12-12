#!/usr/bin/env python3
"""Build remotion/src/beats-v7.json: durations from processed audio (ffprobe),
captions split into <=~11-word cues, word-proportional timing within beat."""
import json, os, re, subprocess
WORK = os.path.expanduser('~/workspace/long-tail-hackathon/video-work')
text = open(os.path.join(WORK, 'NARRATION_V7.md')).read()
parts = re.split(r'## Beat (\d+) —[^\n]*\n', text)
narration = {}
for i in range(1, len(parts), 2):
    narration[int(parts[i])] = ' '.join(l.strip() for l in parts[i+1].splitlines() if l.strip())

VISUALS = {
 # v7: captures are 1920x918 = exact image area; highlights frame the cited
 # panel with NO label (caption strip carries the words; v6 labels occluded).
 1: dict(images=['v7-hero.png'], focus=[50,50], zoomTo=1.03,
         highlight=dict(x=8.5,y=42.5,w=82,h=15.5)),
 2: dict(images=['v7-hero.png','v7-chart.png'], switchFrac=0.5, focus=[50,50], zoomTo=1.03),
 3: dict(images=['v7-chart.png'], focus=[50,50], zoomTo=1.03,
         highlight=dict(x=10.2,y=14.9,w=78.6,h=80)),
 4: dict(images=['v7-followup.png'], focus=[50,50], zoomTo=1.02,
         highlight=dict(x=8.5,y=2,w=82.5,h=95)),
 5: dict(images=['v7-replication.png','v7-heroforest.png'], switchFrac=0.52, focus=[50,50], zoomTo=1.03),
 6: dict(images=['v7-newborn.png','v7-venue.png'], switchFrac=0.66, focus=[50,50], zoomTo=1.02),
 7: dict(images=['v7-agegrid.png','v7-sensitivity.png'], switchFrac=0.42, focus=[50,50], zoomTo=1.02),
 8: dict(images=['v7-limits.png'], focus=[50,50], zoomTo=1.02,
         sequence=[f'v7-interact-{i:02d}.png' for i in range(10)], sequenceFrac=0.48),
 9: dict(images=['v7-hero.png'], focus=[50,45], zoomTo=1.03),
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
json.dump(data, open(os.path.join(WORK, 'remotion/src/beats-v7.json'), 'w'), indent=1)
total = sum(b['frames'] for b in beats) + 108
print('total frames', total, 'secs', total/30)
