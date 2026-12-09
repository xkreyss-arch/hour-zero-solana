#!/bin/bash
# Build demo-video.mp4 from captured site frames + TTS narration parts.
# Frames: shots3/*.png (1920x1080, live site render, fixed app.js + live data)
# Audio: audio/beat*.mp3 + audio/part*.mp3 (Helio TTS)
set -euo pipefail
cd "$(dirname "$0")"
S=shots3
A=audio
OUT=segments
mkdir -p "$OUT"
CAPTION="drawtext=textfile=caption.txt:fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=12:x=w-tw-36:y=h-64"

# seg <name> <frame> <audio> <dur> <caption:0|1>
seg() {
  local name="$1" frame="$2" aud="$3" dur="$4" cap="$5"
  local vf="scale=1920:1080,format=yuv420p"
  [ "$cap" = 1 ] && vf="$vf,$CAPTION"
  ffmpeg -v error -y -loop 1 -framerate 30 -i "$frame" -i "$aud" \
    -filter_complex "[1:a]apad[a]" -map 0:v -map "[a]" -vf "$vf" \
    -t "$dur" -c:v libx264 -preset medium -crf 20 -r 30 \
    -c:a aac -b:a 128k -movflags +faststart "$OUT/$name.mp4"
  echo "built $name ($dur s)"
}

seg s01 "$S/v-hero.png"         "$A/beat1.mp3" 13.41 1
seg s02a "$S/v-hero.png"        "$A/part2a.mp3" 5.92 1
seg s02b "$S/v-decay2.png"      "$A/part2b.mp3" 13.85 0
seg s03 "$S/v-decay2.png"       "$A/beat3.mp3" 17.89 0
seg s04a "$S/v-method-top.png"  "$A/part4a.mp3" 15.04 0
seg s04b "$S/v-method.png"      "$A/part4b.mp3" 8.77 0
seg s05a "$S/v-prov.png"        "$A/part5a.mp3" 6.80 0
seg s05b "$S/v-prov-table.png"  "$A/part5b.mp3" 4.49 0
seg s06 "$S/v-table.png"        "$A/beat6.mp3" 15.41 0
seg s07 "$S/v-venues.png"       "$A/beat7.mp3" 12.57 0
seg s08 "$S/v-cannot-prove.png" "$A/beat8.mp3" 25.25 0
seg s09 "$S/v-hero.png"         "$A/beat9.mp3" 15.66 1

printf "file '%s'\n" "$OUT"/s01.mp4 "$OUT"/s02a.mp4 "$OUT"/s02b.mp4 "$OUT"/s03.mp4 \
  "$OUT"/s04a.mp4 "$OUT"/s04b.mp4 "$OUT"/s05a.mp4 "$OUT"/s05b.mp4 \
  "$OUT"/s06.mp4 "$OUT"/s07.mp4 "$OUT"/s08.mp4 "$OUT"/s09.mp4 > concat.txt
# NOTE: concat paths must be relative to the concat file's dir (video-work/) — they are.
ffmpeg -v error -y -f concat -safe 0 -i concat.txt -c copy ../demo-video-raw.mp4
echo "concatenated -> ../demo-video-raw.mp4"
ffprobe -v error -show_entries format=duration,size -of default=nw=1 ../demo-video-raw.mp4
