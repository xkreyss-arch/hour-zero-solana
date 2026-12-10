import React from 'react';
import { Composition, Series } from 'remotion';
import { Beat } from './Beat';

// Beat audio durations (ffprobe, seconds) -> frames at 30fps, ceiled so no
// narration is ever cut off. Total = 4928 frames = 164.27s = 2:44.3.
const BEATS = [
  {
    id: 'beat1',
    frames: 416, // beat1.mp3 13.84s — hero
    images: ['v-hero.png'],
    title: 'BEAT 1 · THE QUESTION',
    audio: 'beat1.mp3',
  },
  {
    id: 'beat2',
    frames: 603, // beat2.mp3 20.08s — hero, then decay chart note
    images: ['v-hero.png', 'v-decay.png'],
    switchFrame: 187, // 6.24s, end of sentence 1 (ElevenLabs word timings)
    title: 'BEAT 2 · THE METHOD',
    audio: 'beat2.mp3',
  },
  {
    id: 'beat3',
    frames: 576, // beat3.mp3 19.20s — decay curve
    images: ['v-decay.png'],
    title: 'BEAT 3 · THE CURVE — NO CLIFF',
    audio: 'beat3.mp3',
  },
  {
    id: 'beat4',
    frames: 747, // beat4.mp3 24.88s — methodology, then sensitivity table
    images: ['v-method-top.png', 'v-method.png'],
    switchFrame: 497, // 16.56s, end of headline sentence (ElevenLabs word timings)
    title: 'BEAT 4 · SENSITIVITY',
    audio: 'beat4.mp3',
  },
  {
    id: 'beat5',
    frames: 372, // beat5.mp3 12.40s — provenance, then fetch table
    images: ['v-prov.png', 'v-prov-table.png'],
    switchFrame: 240, // 8.0s, end of sentence 1 (ElevenLabs word timings)
    title: 'BEAT 5 · PROVENANCE',
    audio: 'beat5.mp3',
  },
  {
    id: 'beat6',
    frames: 564, // beat6.mp3 18.80s — exact-values table (tiers)
    images: ['v-table.png'],
    title: 'BEAT 6 · RESERVE TIERS',
    audio: 'beat6.mp3',
  },
  {
    id: 'beat7',
    frames: 380, // beat7.mp3 12.64s — venue leaderboard
    images: ['v-venues.png'],
    title: 'BEAT 7 · VENUES',
    audio: 'beat7.mp3',
  },
  {
    id: 'beat8',
    frames: 790, // beat8.mp3 26.32s — limits, then "cannot prove" card
    images: ['v-limits.png', 'v-cannot-prove.png'],
    switchFrame: 395, // 13.16s, halfway through the limits beat
    title: 'BEAT 8 · LIMITS, PLAINLY',
    audio: 'beat8.mp3',
  },
  {
    id: 'beat9',
    frames: 480, // beat9.mp3 16.00s — close on the hero
    images: ['v-hero.png'],
    title: 'BEAT 9 · THE ANSWER',
    audio: 'beat9.mp3',
  },
] as const;

const TOTAL_FRAMES = BEATS.reduce((sum, b) => sum + b.frames, 0); // 4928

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HourZeroDemo"
      component={() => (
        <Series>
          {BEATS.map((b) => (
            <Series.Sequence
              key={b.id}
              durationInFrames={b.frames}
              name={b.id}
            >
              <Beat
                images={[...b.images]}
                switchFrame={
                  'switchFrame' in b ? b.switchFrame : undefined
                }
                title={b.title}
                audio={b.audio}
                durationInFrames={b.frames}
              />
            </Series.Sequence>
          ))}
        </Series>
      )}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
