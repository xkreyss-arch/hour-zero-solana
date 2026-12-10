import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';

export type BeatProps = {
  /** Shot filenames under public/shots/. One image, or two with a dissolve. */
  images: string[];
  /** Frame (local to this beat) at which the dissolve to images[1] completes. */
  switchFrame?: number;
  title: string;
  audio: string;
  durationInFrames: number;
};

const FADE = 12; // frames of fade-to-black at each beat edge
const CHIP_FADE = 15;

const pill: React.CSSProperties = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontSize: 22,
  fontWeight: 600,
  letterSpacing: 1.5,
  padding: '10px 18px',
  borderRadius: 4,
  lineHeight: 1,
  whiteSpace: 'nowrap',
};

export const Beat: React.FC<BeatProps> = ({
  images,
  switchFrame,
  title,
  audio,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();

  // Slow Ken Burns zoom over the whole beat: 1.00 -> 1.035.
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.035]);

  // Dissolve to the second shot, if any.
  const secondOpacity =
    switchFrame === undefined
      ? 0
      : interpolate(frame, [switchFrame - 18, switchFrame], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  // Fade to black at the beat edges.
  const edgeFade =
    frame < FADE
      ? interpolate(frame, [0, FADE], [1, 0])
      : frame > durationInFrames - FADE
        ? interpolate(
            frame,
            [durationInFrames - FADE, durationInFrames],
            [0, 1],
          )
        : 0;

  // Overlay chips fade in at the start, out at the end.
  const chipOpacity =
    frame < CHIP_FADE
      ? interpolate(frame, [0, CHIP_FADE], [0, 1])
      : frame > durationInFrames - CHIP_FADE
        ? interpolate(
            frame,
            [durationInFrames - CHIP_FADE, durationInFrames],
            [1, 0],
          )
        : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#f6f3ec' }}>
      <Audio src={staticFile(`audio/${audio}`)} />
      <AbsoluteFill
        style={{
          transform: `scale(${zoom})`,
        }}
      >
        <Img
          src={staticFile(`shots/${images[0]}`)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </AbsoluteFill>
      {images[1] ? (
        <AbsoluteFill
          style={{
            transform: `scale(${zoom})`,
            opacity: secondOpacity,
          }}
        >
          <Img
            src={staticFile(`shots/${images[1]}`)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      ) : null}

      {/* Beat title — top-left margin (empty paper, never over site content). */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 24,
          opacity: chipOpacity,
        }}
      >
        <div
          style={{
            ...pill,
            fontSize: 20,
            letterSpacing: 1,
            backgroundColor: '#211d18',
            color: '#f6f3ec',
          }}
        >
          {title}
        </div>
      </div>

      {/* LIVE badge — top-right margin. The site also carries its own LIVE
          badges; this one guarantees the badge is in frame on every beat. */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          right: 24,
          opacity: chipOpacity,
        }}
      >
        <div
          style={{
            ...pill,
            backgroundColor: '#006b43',
            color: '#ffffff',
          }}
        >
          ● LIVE · n=489 pools
        </div>
      </div>

      {/* AI-narration label — bottom-right margin, clear of the endpoints
          text (right column of the provenance shot) and of every stat. */}
      <div
        style={{
          position: 'absolute',
          bottom: 24,
          right: 24,
          opacity: chipOpacity,
        }}
      >
        <div
          style={{
            ...pill,
            fontSize: 18,
            letterSpacing: 1,
            padding: '8px 14px',
            backgroundColor: 'rgba(33, 29, 24, 0.88)',
            color: '#f6f3ec',
          }}
        >
          Narration: ElevenLabs AI voice (Magellan)
        </div>
      </div>

      {/* Edge fade to black. */}
      <AbsoluteFill
        style={{ backgroundColor: '#000000', opacity: edgeFade }}
      />
    </AbsoluteFill>
  );
};
