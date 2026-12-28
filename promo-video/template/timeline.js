/* eslint-disable */
// One place for every time in the video. Scene starts sit on bar lines of the music (run tools/beats.py on the track first).
export const BEAT = 60 / 105.02;            // seconds per beat of the track (tools/beats.py)
export const beat = (n) => n * BEAT;
export const MUSIC_OFFSET = 0;               // seconds into the track where the video starts (a beat boundary)
export const T = { hook: 0, end: beat(12), finish: beat(12) + 5.5 };
export const VO = { l0: 0.4, l1: beat(12) + 0.5 };   // when each narration take starts
export const HITS = [T.end];                 // moments that get a flash and a camera jolt
