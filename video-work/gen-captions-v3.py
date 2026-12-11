#!/usr/bin/env python3
"""Build remotion/src/beats-v3.json: beat frames from ffprobe durations +
burned-in caption cues split from NARRATION_V3.md, timed proportionally
to word count within each beat."""
import json, math, os, re, subprocess

WORK = os.path.dirname(os.path.abspath(__file__))
FPS = 30
SHOTS = {1: ['v3-hero.png'], 2: ['v3-hero.png', 'v3-chart.png'],
         3: ['v3-chart.png'], 4: ['v3-followup.png'],
         5: ['v3-replication.png'], 6: ['v3-sensitivity.png'],
         7: ['v3-prov.png'], 8: ['v3-method.png'], 9: ['v3-hero.png']}

def duration(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
        'format=duration', '-of', 'csv=p=0', path], text=True)
    return float(out.strip())

def cues(text, total_frames):
    # split into sentences, then long sentences at clause punctuation
    sents = re.split(r'(?<=[.!?])\s+', text)
    chunks = []
    for s in sents:
        while len(s.split()) > 16:
            # break at the comma/semicolon/colon/dash nearest the middle
            words = s.split()
            best = None
            for i, w in enumerate(words[:-4]):
                if w.endswith((',', ';', ':', '—')) and i >= 5:
                    if best is None or abs(i - len(words) / 2) < abs(best - len(words) / 2):
                        best = i
            if best is None:
                break
            chunks.append(' '.join(words[:best + 1]))
            s = ' '.join(words[best + 1:])
        chunks.append(s)
    total_words = sum(len(c.split()) for c in chunks)
    out, start = [], 0
    for i, c in enumerate(chunks):
        span = round(total_frames * len(c.split()) / total_words)
        end = total_frames if i == len(chunks) - 1 else min(total_frames, start + span)
        out.append({'text': c, 'start': start, 'end': end})
        start = end
    return out

text = open(os.path.join(WORK, 'NARRATION_V3.md')).read()
parts = re.split(r'## Beat (\d+) —[^\n]*\n', text)
beats = []
for i in range(1, len(parts), 2):
    n = int(parts[i])
    body = ' '.join(parts[i + 1].split())
    dur = duration(os.path.join(WORK, 'audio-v3', f'beat{n}.mp3'))
    frames = math.ceil(dur * FPS)
    beat = {'id': f'beat{n}', 'frames': frames, 'audioSecs': dur,
            'images': SHOTS[n], 'audio': f'beat{n}.mp3',
            'captions': cues(body, frames)}
    if n == 2:
        beat['switchFrame'] = frames // 2
    beats.append(beat)
    print(n, dur, frames, len(beat['captions']), 'cues')

total = sum(b['frames'] for b in beats)
print('narration frames', total, total / FPS, 's; +endcard 105f =', (total + 105) / FPS)
json.dump({'beats': beats, 'endCardFrames': 105},
          open(os.path.join(WORK, 'remotion', 'src', 'beats-v3.json'), 'w'),
          indent=1, ensure_ascii=False)
