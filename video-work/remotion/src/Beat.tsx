import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';

export type CaptionCue = { text: string; start: number; end: number };

export type BeatProps = {
  images: string[];
  switchFrame?: number;
  audio: string;
  durationInFrames: number;
  captions: CaptionCue[];
};

const FADE = 10;

export const Beat: React.FC<BeatProps> = ({
  images,
  switchFrame,
  audio,
  durationInFrames,
  captions,
}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.03]);
  const secondOpacity =
    switchFrame === undefined
      ? 0
      : interpolate(frame, [switchFrame - 18, switchFrame], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const edgeFade =
    frame < FADE
      ? interpolate(frame, [0, FADE], [1, 0])
      : frame > durationInFrames - FADE
        ? interpolate(frame, [durationInFrames - FADE, durationInFrames], [0, 1])
        : 0;
  const cue = captions.find((c) => frame >= c.start && frame < c.end);

  return (
    <AbsoluteFill style={{ backgroundColor: '#f6f3ec' }}>
      <Audio src={staticFile(`audio/${audio}`)} />
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <Img
          src={staticFile(`shots/${images[0]}`)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </AbsoluteFill>
      {images[1] ? (
        <AbsoluteFill style={{ transform: `scale(${zoom})`, opacity: secondOpacity }}>
          <Img
            src={staticFile(`shots/${images[1]}`)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : null}

      {/* AI-narration label — top-right margin, clear of captions and stats. */}
      <div
        style={{
          position: 'absolute',
          top: 22,
          right: 22,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          fontSize: 19,
          fontWeight: 600,
          letterSpacing: 0.6,
          padding: '8px 14px',
          borderRadius: 4,
          backgroundColor: 'rgba(33, 29, 24, 0.88)',
          color: '#f6f3ec',
          whiteSpace: 'nowrap',
        }}
      >
        Narration: ElevenLabs AI voice (Magellan)
      </div>

      {/* Burned-in captions, bottom-centre. */}
      {cue ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 34,
            display: 'flex',
            justifyContent: 'center',
            padding: '0 160px',
          }}
        >
          <div
            style={{
              fontFamily:
                '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
              fontSize: 41,
              fontWeight: 600,
              lineHeight: 1.28,
              textAlign: 'center',
              color: '#ffffff',
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              borderRadius: 10,
              padding: '14px 28px',
              maxWidth: 1560,
            }}
          >
            {cue.text}
          </div>
        </div>
      ) : null}

      <AbsoluteFill style={{ backgroundColor: '#000000', opacity: edgeFade }} />
    </AbsoluteFill>
  );
};

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const font =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#211d18',
        color: '#f6f3ec',
        fontFamily: font,
        alignItems: 'center',
        justifyContent: 'center',
        opacity,
      }}
    >
      <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: 1 }}>
        Hour Zero
      </div>
      <div style={{ fontSize: 36, marginTop: 18, color: '#d8d2c4' }}>
        65 hours later, only 4 of 489 pools still clear the alive bar.
      </div>
      <div style={{ fontSize: 40, fontWeight: 700, marginTop: 56 }}>
        xkreyss-arch.github.io/hour-zero-solana
      </div>
      <div style={{ fontSize: 34, marginTop: 16, color: '#d8d2c4' }}>
        github.com/xkreyss-arch/hour-zero-solana
      </div>
      <div style={{ fontSize: 30, marginTop: 52, color: '#b8b1a0' }}>
        Data by CoinGecko API
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 30,
          right: 34,
          fontSize: 21,
          color: '#b8b1a0',
        }}
      >
        Narration: ElevenLabs AI voice (Magellan)
      </div>
    </AbsoluteFill>
  );
};
