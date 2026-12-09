import React from 'react';
import { Composition, Series } from 'remotion';
import { Beat } from './Beat';

// Beat audio durations (ffprobe, seconds) -> frames at 30fps, ceiled so no
// narration is ever cut off. Total = 4600 frames = 153.33s = 2:33.3.
const BEATS = [
  {
    id: 'beat1',
    frames: 395, // beat1.mp3 13.16s — hero
    images: ['v-hero.png'],
    title: 'BEAT 1 · THE QUESTION',
    audio: 'beat1.mp3',
  },
  {
    id: 'beat2',
    frames: 604, // beat2.mp3 20.12s — hero, then decay chart note
    images: ['v-hero.png', 'v-decay.png'],
    switchFrame: 177, // 5.9s, matches the old part2a/part2b split
    title: 'BEAT 2 · THE METHOD',
    audio: 'beat2.mp3',
  },
  {
    id: 'beat3',
    frames: 530, // beat3.mp3 17.64s — decay curve
    images: ['v-decay.png'],
    title: 'BEAT 3 · THE CURVE — NO CLIFF',
    audio: 'beat3.mp3',
  },
  {
    id: 'beat4',
    frames: 700, // beat4.mp3 23.32s — methodology, then sensitivity table
    images: ['v-method-top.png', 'v-method.png'],
    switchFrame: 451, // 15.04s, matches the old part4a/part4b split
    title: 'BEAT 4 · SENSITIVITY',
    audio: 'beat4.mp3',
  },
  {
    id: 'beat5',
    frames: 341, // beat5.mp3 11.36s — provenance, then fetch table
    images: ['v-prov.png', 'v-prov-table.png'],
    switchFrame: 204, // 6.8s, matches the old part5a/part5b split
    title: 'BEAT 5 · PROVENANCE',
    audio: 'beat5.mp3',
  },
  {
    id: 'beat6',
    frames: 455, // beat6.mp3 15.16s — exact-values table (tiers)
    images: ['v-table.png'],
    title: 'BEAT 6 · RESERVE TIERS',
    audio: 'beat6.mp3',
  },
  {
    id: 'beat7',
    frames: 370, // beat7.mp3 12.32s — venue leaderboard
    images: ['v-venues.png'],
    title: 'BEAT 7 · VENUES',
    audio: 'beat7.mp3',
  },
  {
    id: 'beat8',
    frames: 750, // beat8.mp3 25.00s — limits, then "cannot prove" card
    images: ['v-limits.png', 'v-cannot-prove.png'],
    switchFrame: 375, // 12.5s, halfway through the limits beat
    title: 'BEAT 8 · LIMITS, PLAINLY',
    audio: 'beat8.mp3',
  },
  {
    id: 'beat9',
    frames: 455, // beat9.mp3 15.16s — close on the hero
    images: ['v-hero.png'],
    title: 'BEAT 9 · THE ANSWER',
    audio: 'beat9.mp3',
  },
] as const;

const TOTAL_FRAMES = BEATS.reduce((sum, b) => sum + b.frames, 0); // 4600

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
