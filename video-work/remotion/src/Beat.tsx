import {AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';

export type CaptionCue = {text: string; start: number; end: number};
export type Highlight = {x: number; y: number; w: number; h: number; label?: string};
export type BeatProps = {
  images: string[]; switchFrame?: number; sequence?: string[]; sequenceStart?: number;
  focus?: [number, number]; zoomTo?: number; highlight?: Highlight;
  audio: string; durationInFrames: number; captions: CaptionCue[];
};
const FADE = 10;
const IMG_H = 918; // caption strip below the image: captions never occlude the chart
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export const Beat: React.FC<BeatProps> = ({images, switchFrame, sequence, sequenceStart,
  focus = [50, 50], zoomTo = 1.06, highlight, audio, durationInFrames, captions}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, durationInFrames], [1, zoomTo]);
  const origin = `${focus[0]}% ${focus[1]}%`;
  const secondOpacity = switchFrame === undefined ? 0
    : interpolate(frame, [switchFrame - 18, switchFrame], [0, 1],
        {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const edgeFade = frame < FADE ? interpolate(frame, [0, FADE], [1, 0])
    : frame > durationInFrames - FADE
      ? interpolate(frame, [durationInFrames - FADE, durationInFrames], [0, 1]) : 0;
  const cue = captions.find((c) => frame >= c.start && frame < c.end);
  let seqImg: string | null = null; let seqOpacity = 0;
  if (sequence && sequence.length && sequenceStart !== undefined && frame >= sequenceStart) {
    const span = durationInFrames - sequenceStart;
    const idx = Math.min(sequence.length - 1,
      Math.floor(((frame - sequenceStart) / span) * sequence.length));
    seqImg = sequence[idx];
    seqOpacity = interpolate(frame, [sequenceStart, sequenceStart + 14], [0, 1],
      {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  }
  const layer = (src: string, opacity: number) => (
    <div style={{position: 'absolute', top: 0, left: 0, width: 1920, height: IMG_H,
                 overflow: 'hidden', opacity}}>
      <div style={{width: '100%', height: '100%', transform: `scale(${zoom})`,
                   transformOrigin: origin}}>
        <Img src={staticFile(`shots/${src}`)}
             style={{width: '100%', height: '100%', objectFit: 'cover',
                     objectPosition: 'top center'}} />
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{backgroundColor: '#f6f3ec'}}>
      <Audio src={staticFile(`audio/${audio}`)} />
      {layer(images[0], 1)}
      {images[1] ? layer(images[1], secondOpacity) : null}
      {seqImg ? layer(seqImg, seqOpacity) : null}
      {highlight && seqOpacity < 0.5 ? (
        <div style={{position: 'absolute', left: `${highlight.x}%`,
                     top: (highlight.y / 100) * IMG_H, width: `${highlight.w}%`,
                     height: (highlight.h / 100) * IMG_H, border: '5px solid #a67c00',
                     borderRadius: 10, boxShadow: '0 0 0 3px rgba(246,243,236,0.85)',
                     pointerEvents: 'none'}}>
          {highlight.label ? (
            <div style={{position: 'absolute', top: -44, left: -5, fontFamily: FONT,
                         fontSize: 25, fontWeight: 700, padding: '6px 14px', borderRadius: 6,
                         backgroundColor: '#6d4c00', color: '#f6f3ec', whiteSpace: 'nowrap'}}>
              {highlight.label}
            </div>) : null}
        </div>) : null}
      <div style={{position: 'absolute', top: 20, right: 22, fontFamily: FONT, fontSize: 19,
                   fontWeight: 600, letterSpacing: 0.6, padding: '8px 14px', borderRadius: 4,
                   backgroundColor: 'rgba(33, 29, 24, 0.88)', color: '#f6f3ec',
                   whiteSpace: 'nowrap'}}>
        Narration: ElevenLabs AI voice (Magellan)
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: IMG_H, height: 1080 - IMG_H,
                   backgroundColor: '#211d18', display: 'flex', alignItems: 'center',
                   justifyContent: 'center', padding: '0 180px'}}>
        {cue ? (
          <div style={{fontFamily: FONT, fontSize: 40, fontWeight: 600, lineHeight: 1.25,
                       textAlign: 'center', color: '#ffffff'}}>{cue.text}</div>) : null}
      </div>
      <AbsoluteFill style={{backgroundColor: '#000000', opacity: edgeFade}} />
    </AbsoluteFill>
  );
};

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 15], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: '#211d18', color: '#f6f3ec', fontFamily: FONT,
                          alignItems: 'center', justifyContent: 'center', opacity}}>
      <div style={{fontSize: 84, fontWeight: 800, letterSpacing: 1}}>Hour Zero</div>
      <div style={{fontSize: 36, marginTop: 18, color: '#d8d2c4'}}>
        65 hours later, only 4 of 489 pools still clear the alive bar.
      </div>
      <div style={{fontSize: 32, marginTop: 12, color: '#d8d2c4'}}>
        Newborn pools, first hour: 48.9% → 45.5% — flat on pump.fun, −21pp off it.
      </div>
      <div style={{fontSize: 40, fontWeight: 700, marginTop: 52}}>
        xkreyss-arch.github.io/hour-zero-solana
      </div>
      <div style={{fontSize: 34, marginTop: 16, color: '#d8d2c4'}}>
        github.com/xkreyss-arch/hour-zero-solana
      </div>
      <div style={{fontSize: 30, marginTop: 48, color: '#b8b1a0'}}>Data by CoinGecko API</div>
      <div style={{position: 'absolute', bottom: 30, right: 34, fontSize: 21, color: '#b8b1a0'}}>
        Narration: ElevenLabs AI voice (Magellan)
      </div>
    </AbsoluteFill>
  );
};
