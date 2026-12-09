#!/bin/bash
# Verify the rendered Remotion demo video: ffprobe + frame grabs at >=10
# timestamps across all 9 beats. Frames land in video-work/verify-frames/.
set -euo pipefail
cd "$(dirname "$0")"
V="../demo-video.mp4"
[ -f "$V" ] || { echo "MISSING $V"; exit 1; }
echo "== ffprobe =="
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration,size -of default=noprint_wrappers=1 "$V"
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of default=noprint_wrappers=1 "$V"
mkdir -p verify-frames
# timestamps (s): mid-beat for each beat + dissolve moments
for t in 6 16 25 40 55 70 82 95 105 118 130 145; do
  ffmpeg -v error -y -ss "$t" -i "$V" -frames:v 1 "verify-frames/f$t.jpg"
  echo "grabbed t=$t"
done
echo "== frame sizes =="
ls -la verify-frames/
