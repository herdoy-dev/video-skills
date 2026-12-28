#!/bin/zsh
# master.sh <dir> <seconds> <output-name> [audio]   masters audio/voice.wav + bed.wav + sfx.wav and muxes with out/video.mp4
set -e; cd ${1:?dir}; LEN=${2:?seconds}; NAME=${3:?output name}
ffmpeg -v error -y -i audio/voice.wav -i audio/bed.wav -i audio/sfx.wav -filter_complex "[0:a]highpass=f=80,lowpass=f=12000,deesser[v];[v][1:a][2:a]amix=inputs=3:normalize=0,loudnorm=I=-16:TP=-2:LRA=7[a]" -map "[a]" -t $LEN -c:a aac -b:a 256k -ar 48000 audio/mix.m4a
ffmpeg -i audio/mix.m4a -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):" | tr -s ' \n' ' '; echo "(target: I near -16 LUFS, peak at or under -2 dBFS)"
[[ "$4" == "audio" || ! -f out/video.mp4 ]] && exit 0
ffmpeg -v error -y -i out/video.mp4 -i audio/mix.m4a -map 0:v -map 1:a -c copy -movflags +faststart -shortest $NAME.mp4
ffmpeg -v error -y -i out/video.mp4 -i audio/voice.wav -map 0:v -map 1:a -af "highpass=f=80,lowpass=f=12000,deesser,loudnorm=I=-16:TP=-2:LRA=7" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest $NAME-voice-only.mp4
ffmpeg -v error -y -i $NAME.mp4 -vf "fps=32/$LEN,scale=480:-1,tile=8x4" -frames:v 1 -update 1 out/final-sheet.jpg
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of default=nw=1 $NAME.mp4 | tr '\n' ' '; echo; echo "check out/final-sheet.jpg"
