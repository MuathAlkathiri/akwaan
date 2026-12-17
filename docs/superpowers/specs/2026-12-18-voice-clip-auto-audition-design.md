# Voice clips: prepared, one-key approval — design

Date: 2026-12-18 · Owner: Muath · Status: 🟡 DESIGN APPROVED (approach) — NOT IMPLEMENTED

## Why
Approving a voice question («من الزعيم صاحب هذا الصوت في المقطع؟», voice-mimic and
similar) today means: six YouTube results per candidate, listen to each, guess a
start second from chips (0:00/0:15/0:30…), then «اختر هذا». One to two minutes
per question; the owner finds it exhausting. Listening and guessing is machine
work; the owner should only judge.

## Goal
Per question the owner hears **one prepared 6–8 s clip** that starts on the
character speaking, and decides with one key. Target: 5–10 s per question.

Non-goals: changing how questions are generated; changing the player game.
Anti-goals: a prepared clip that is music/fight noise; a paid call per result
listened; losing today's manual path.

## Approaches
- **A. Full (chosen by owner):** the Mac fetch service ranks results, fetches the
  top 3, finds speech locally (Whisper, free), cuts the clip, one cheap Gemini
  check confirms it is a voice; a new one-question review screen with keys.
- B. Screen + keys only: halves the time but keeps listening/guessing on the owner.

## Design (A)

### 1. Ranking (server, where results are offered today)
`youtube-song-search.provider.ts` / the voice offer path orders results by:
title contains voice lines / dialogue / quotes / all lines / صوت → up;
boss fight / gameplay / walkthrough / full game / reaction → down;
duration ≤ 15 min up, > 30 min down. Pure function, unit-tested.

### 2. Preparation (Mac service, `ai/scripts/fetch_youtube_audio.py`)
For each voice candidate waiting with offered results and no prepared clip:
- fetch a window of the top 3 ranked results (first 180 s; existing section
  logic);
- run local speech detection (faster-whisper `small`, CPU, installed by the
  service into its own venv like yt-dlp) → speech segments;
- choose the first segment ≥ 2 s with words; cut `[start − 0.3 s, +8 s]` with
  ffmpeg; up to 3 prepared clips per candidate, best first;
- upload each as a **prepared clip** (new endpoint, below) with videoId, start,
  length, transcript snippet.
- No speech found → report «ما لقيت كلام» on that result; nothing uploaded.

### 3. Confirmation (server, existing `media-audio-check.service.ts`)
One Gemini listen per prepared clip asks «is this a single character speaking,
not music/combat noise?» → `voiceOk` + one line. Estimated ≤ $0.002 per clip
(8 s of audio) — **verify the price and get the owner's yes before enabling**;
switch `ENGINE_VOICE_CLIP_CHECK_ENABLED`, default off (clips still offered,
marked «ما تأكدنا»).

### 4. Storage / API
Candidate media slot gains `preparedClips[]` `{ videoId, startSeconds,
seconds, transcript?, voiceOk?, checkNote?, audioUrl }`. Endpoints:
`POST …/candidates/:id/media/:slot/prepared-clips` (service token, as the fetch
service uses today) and approve = existing choose path with the prepared clip
(no second fetch: the clip is attached as media and auto-approved, as a chosen
clip with a start second is today).

### 5. Review screen (Admin, content-engine review)
A focused mode for candidates whose slot has prepared clips:
- one question full width, counter (3/12), answer shown, prepared clip
  autoplays;
- keys: **Enter** approve clip + question, **→** next prepared clip,
  **Space** replay, **X** reject question, **←** previous question;
- «خيارات ثانية» collapses today's full result list (manual path unchanged);
- question with no prepared clip yet shows «يتجهّز…» and is skipped to the end.

## Delivery
Staging first (PRs to `staging`), then the owner decides the prod release. The
fetch service must be re-installed (`--install-service`) for staging and prod
after the script changes. No paid call before the owner's yes.

## Left to the builder
Exact Whisper model size if `small` is too slow on the Mac (< 10 s per clip is
the bar); storage location of prepared clip audio (reuse the media library
store); visual styling within the existing review design.
