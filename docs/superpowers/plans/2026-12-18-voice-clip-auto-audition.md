# Voice clips: prepared, one-key approval — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** For a voice question the owner hears one prepared 6–8 s clip that starts on the character speaking and decides with one key.

**Architecture:** The server ranks the YouTube results it already offers on game-sound slots and lists voice slots that still need clips. The owner's Mac fetch service (`ai/scripts/fetch_youtube_audio.py`) fetches the top 3 results, finds speech locally with faster-whisper, cuts 8 s clips with ffmpeg and uploads them as *prepared clips* on the slot (stored in the media library store, not attached). Optionally (switch, default off) Gemini listens once per prepared clip. A new Admin review mode plays the prepared clip and approves clip + question with Enter.

**Tech Stack:** NestJS + Mongoose (jest), Next.js + React (vitest + Testing Library), Python 3 stdlib + faster-whisper + yt-dlp + ffmpeg (unittest).

**Spec:** `docs/superpowers/specs/2026-12-18-voice-clip-auto-audition-design.md`

## Global Constraints

- Every paid Gemini call for prepared clips is behind `ENGINE_VOICE_CLIP_CHECK_ENABLED`, default **off** (`true|1|yes|on` enables; anything else, or unset, is off). Off → clips are still offered, marked «ما تأكدنا».
- No paid call in tests or development (tests stub `fetch`; at most 2 real calls, made by the controller, not by implementers).
- Today's manual result list (six YouTube results, chips, «اختر هذا», fetch service bringing a chosen clip) keeps working unchanged.
- Whisper runs on the Mac only, in the fetch service's own venv (`~/.cache/akwaan/yt-dlp-venv`), model from `AKWAAN_WHISPER_MODEL`, default `small`, CPU, `int8`. Bar: < 10 s per clip.
- Clip: start = first speech segment ≥ 2 s with words, minus 0.3 s (not below 0); length 8 s; at most 3 prepared clips per slot, best (lowest rank) first.
- Preparation window: the first 180 s of each video.
- No speech found on a result → note «ما لقيت كلام» on that result; nothing uploaded for it.
- Prepared clip writes do **not** bump `mediaReviewRevision` (the owner's open page must not get a conflict), but are refused (409) if the revision moved or the slot gained an asset.
- One-off scripts go in `ai/workbench/scripts/`. Do not reinstall the LaunchAgent. Integration suites one at a time.
- Arabic UI copy exactly as written in this plan.

## Review Focus

1. A slot the owner already chose manually (`pendingFetch` set) or that has an asset must never be listed for preparation, and a prepared clip arriving after the owner's choice must be refused (409), not overwrite it.
2. A video shorter than 180 s, or whose speech starts at 175 s, must still give a full-length cut or be skipped — never an empty/1 s file uploaded (ffmpeg cut shorter than 3 s → treated as no clip).
3. Keyboard keys in the review mode must not fire while focus is in an input/textarea, and Space must not scroll the page.
4. A slot whose preparation finished with zero clips must leave the review mode's automatic path and show today's list (no endless «يتجهّز…»).
5. With the switch off (or no API key) no network call is made by the voice check — the clip is stored with `voiceOk` absent.

---

### Task 1: Voice ranking + which slots are voice slots (backend, pure)

**Files:**
- Modify: `backend/src/modules/content-engine/infrastructure/youtube-song-search.provider.ts`
- Modify: `backend/src/modules/content-engine/domain/candidate-media-intent.ts`
- Modify: `backend/src/modules/content-engine/application/candidate-media-enrichment.service.ts` (`gameSoundSuggestions`)
- Test: `backend/src/modules/content-engine/infrastructure/youtube-voice-ranking.spec.ts`, `backend/src/modules/content-engine/domain/voice-clip-intent.spec.ts`

**Interfaces:**
- Produces: `export function rankVoiceVideos(videos: readonly YoutubeVideo[]): YoutubeVideo[]` (stable: equal scores keep input order).
- Produces: `export function isVoiceClipIntent(intent: Pick<CandidateAudioIntent, 'subject' | 'subjectAr' | 'cue' | 'sourceContext' | 'songPreview' | 'youtubeSearch' | 'pinnedClip'>): boolean`.

Score for `rankVoiceVideos`: +2 when title matches `/voice ?lines?|dialogue|quotes?|all lines|صوت/i`; −2 when it matches `/boss fight|gameplay|walkthrough|full game|reaction/i`; +1 when `seconds !== null && seconds <= 900`; −1 when `seconds !== null && seconds > 1800`.

`isVoiceClipIntent`: true only when `youtubeSearch === true`, not `songPreview`, no `pinnedClip`, and any of subject/subjectAr/cue/sourceContext matches `/\b(voice|says?|said|line|lines|quote|dialogue|speech|taunt|shout|laugh)\b|صوت|عبارة|يقول|جملة|كلام|صرخة|ضحكة/i`.

- [ ] **Step 1: Write failing tests**
  - `rankVoiceVideos` puts `"Kratos all voice lines"` (600 s) before `"God of War full game walkthrough"` (36000 s) when given in the opposite order; keeps input order for two equal-score videos; a `seconds: null` video gets no duration points.
  - `isVoiceClipIntent` true for `{youtubeSearch:true, subject:'Baldur', cue:'Baldur voice line'}` and for `{youtubeSearch:true, subjectAr:'صوت ألتمت سكارليت ويتش', ...}`; false for `{youtubeSearch:true, cue:'boss theme music'}`, false when `songPreview:true`, false without `youtubeSearch`.
- [ ] **Step 2:** `cd backend && npx jest src/modules/content-engine/infrastructure/youtube-voice-ranking.spec.ts src/modules/content-engine/domain/voice-clip-intent.spec.ts` → FAIL (not exported).
- [ ] **Step 3:** Implement both; in `gameSoundSuggestions`, when `isVoiceClipIntent(intent)`, apply `rankVoiceVideos` to the `rankYoutubeVideos(...)` output before `.slice(0, YOUTUBE_SUGGESTION_LIMIT)`.
- [ ] **Step 4:** Same jest command → PASS; also `npx jest src/modules/content-engine/application/candidate-media-enrichment.youtube.spec.ts` stays green.
- [ ] **Step 5: Commit** `feat(engine): rank voice results and tell voice slots apart`

### Task 2: Prepared clips on the slot (domain + review service + controller)

**Files:**
- Modify: `backend/src/modules/content-engine/domain/candidate-media-plan.ts`
- Modify: `backend/src/modules/content-engine/application/candidate-media-review.service.ts`
- Modify: `backend/src/modules/content-engine/presentation/content-engine-review.controller.ts` (+ its DTO file where `CandidateMediaAttachDto` lives)
- Test: `backend/src/modules/content-engine/application/candidate-media-review.prepared-clips.spec.ts`, `backend/src/modules/content-engine/presentation/content-engine-review.controller.spec.ts` (route content types)

**Interfaces:**
- Consumes: `isVoiceClipIntent` (Task 1).
- Produces (domain):
  ```ts
  export interface CandidatePreparedClip {
    videoId: string; downloadUrl: string; rank: number;
    startSeconds: number; seconds: number; transcript?: string;
    voiceOk?: boolean; checkNote?: string;
    audioUrl: string; asset: CandidateMediaAsset;
    provenance: CandidateMediaProvenance; rights: CandidateMediaRights;
    preparedAt: string;
  }
  export interface CandidateVoicePreparation { finishedAt: string; notes: Array<{ videoId: string; note: string }> }
  ```
  `CandidateMediaSlot` gains `preparedClips?: CandidatePreparedClip[] | null; preparation?: CandidateVoicePreparation | null`.
  `export const MAX_PREPARED_CLIPS = 3`; `export function withPreparedClip(clips: readonly CandidatePreparedClip[] | null | undefined, clip: CandidatePreparedClip): CandidatePreparedClip[]` — replaces a clip with the same `videoId`, sorts by `rank`, keeps the first 3.
- Produces (service `CandidateMediaReviewService`):
  - `pendingVoicePreparations(): Promise<Array<{ candidateId; jobId; slotKey; title; expectedMediaReviewRevision; videos: Array<{ videoId; downloadUrl; title; seconds: number | null }> }>>` — open candidates (same filter as `pendingFetches`), audio slot with no asset, no `pendingFetch`, no `preparation.finishedAt`, `isVoiceClipIntent(audioIntentOf(...))`, at least one YouTube suggestion; `videos` = first 3 YouTube suggestions in slot order. Limit 200 candidates.
  - `attachPreparedClip(candidateId, slotKey, dto: PreparedClipUploadDto, file, actor)` → `review.detail(candidateId)`. Validates: audio slot, `derivedFromUrl` is a YouTube suggestion of the slot, MP3 only, slot has no asset (409 `MEDIA_SLOT_ALREADY_FILLED`), revision equals `dto.expectedMediaReviewRevision` (409 via `assertExpectedRevision`), clip duration ≤ 12 s via `trimmer.durationSeconds` when the trimmer is available (422 `PREPARED_CLIP_TOO_LONG`). Ingests with `this.audio.ingestBytes`, writes `preparedClips` via `withPreparedClip` with the **same** `mediaReviewRevision`, event `media_clip_prepared`.
  - `finishVoicePreparation(candidateId, slotKey, dto: { expectedMediaReviewRevision: number; notes: {videoId; note}[] }, actor)` → sets `preparation`, same revision, event `media_preparation_finished`.
  - `choosePreparedClip(candidateId, slotKey, dto: { expectedMediaReviewRevision: number; audioUrl: string }, actor)` → finds the clip (400 `PREPARED_CLIP_UNKNOWN`), attaches its stored `asset` with `replaceMediaSlotAsset` (provenance from the clip + `actorId`, `licenceNote` `${YOUTUBE_LICENCE_NOTE} · prepared from ${startSeconds}s, ${seconds}s`, rights via `liveRights`), then `recordMediaReview` approved with explanation `Prepared clip from ${startSeconds}s, chosen in voice review`, sets `draft.${targetPath}` exactly as `attachUpload` does, keeps suggestions and preparedClips, `textRevisionMustMatch: true`, event `media_attached` with `details.source: 'prepared-clip'`.
- Produces (routes, same guards as the rest of the controller):
  - `GET /admin/content-engine/pending-voice-preparations`
  - `POST /admin/content-engine/candidates/:candidateId/media/:slotKey/prepared-clips` (multipart, field `asset`, same interceptor as `/asset`; body `expectedMediaReviewRevision, derivedFromUrl, startSeconds, seconds, rank, transcript?`)
  - `POST …/:slotKey/prepared-clips/done` (JSON)
  - `POST …/:slotKey/prepared-clips/choose` (JSON)

- [ ] **Step 1: Write failing tests** (mock model in the style of `candidate-media-review.youtube.spec.ts`):
  - `withPreparedClip` keeps 3, sorted by rank, same videoId replaced.
  - pending list includes a voice slot with 5 YouTube suggestions (returns 3 videos) and excludes: slot with `pendingFetch`, slot with asset, slot with `preparation.finishedAt`, non-voice intent, approved candidate.
  - upload stores a clip, `mediaReviewRevision` unchanged in the `$set`; upload to a slot with an asset → 409 `MEDIA_SLOT_ALREADY_FILLED`; stale revision → 409; unknown `derivedFromUrl` → 400.
  - choose attaches the clip's asset url to `draft.<targetPath>` and the slot review is `approved`; unknown `audioUrl` → 400.
  - controller spec: the prepared-clips route is multipart, done/choose are JSON.
- [ ] **Step 2:** `npx jest src/modules/content-engine/application/candidate-media-review.prepared-clips.spec.ts src/modules/content-engine/presentation/content-engine-review.controller.spec.ts` → FAIL.
- [ ] **Step 3:** Implement as above.
- [ ] **Step 4:** Same command → PASS; `npx jest src/modules/content-engine/application/candidate-media-review` (all existing review specs) → PASS; `npx tsc --noEmit -p tsconfig.json` → no errors.
- [ ] **Step 5: Commit** `feat(engine): prepared voice clips on audio slots`

### Task 3: One Gemini voice check per prepared clip, behind a switch

**Files:**
- Modify: `backend/src/modules/content-engine/application/media-audio-check.service.ts`
- Modify: `backend/src/modules/content-engine/application/candidate-media-review.service.ts` (`attachPreparedClip`)
- Modify: `backend/.env.example` (or the env doc the repo uses for `ENGINE_MEDIA_AUDIO_CHECK_ENABLED`) — add `ENGINE_VOICE_CLIP_CHECK_ENABLED=false`
- Test: `backend/src/modules/content-engine/application/media-audio-check.voice-clip.spec.ts`, extend `candidate-media-review.prepared-clips.spec.ts`

**Interfaces:**
- Produces: `isVoiceClipCheckEnabled(): boolean` (= `isAvailable()` && switch on); `checkVoiceClip(input: { jobId?: string; reservationKey: string; audioBytes: Buffer; characterOrSource: string; clipTitle: string }): Promise<{ status: 'checked' | 'unchecked'; voiceOk?: boolean; note?: string }>`; exported pure `interpretVoiceClip(raw: string)`.
- Prompt asks: is this one character speaking (a voice line), not music, combat noise or a narrator over gameplay? Reply JSON only `{"voiceOk":false,"heard":"…","note":"سطر عربي قصير"}`. Uses the existing `listen()` (budget reservation, OpenRouter → Gemini fallback), `mimetype: 'audio/mpeg'`.
- `attachPreparedClip` calls it only when `isVoiceClipCheckEnabled()`; stores `voiceOk`/`checkNote` (note ≤ 160 chars). Reservation key `${candidateId}:${slotKey}:prep:${videoId}`; `jobId` = candidate's jobId.

- [ ] **Step 1: Write failing tests:** switch unset → `checkVoiceClip` returns `unchecked` and the stubbed `fetchOverride` is never called; switch `true` + `OPENROUTER_API_KEY` + `ENGINE_MEDIA_ENRICHMENT_ENABLED` (whatever `resolveEngineMediaFlags` needs — copy from `media-audio-check.service.spec.ts`) with a stubbed reply `{"voiceOk":true,"note":"صوت باردر واضح"}` → `{status:'checked', voiceOk:true, note:'صوت باردر واضح'}`; `interpretVoiceClip('garbage')` → `unchecked`. Review spec: with the check stubbed to `voiceOk:false`, the stored clip has `voiceOk:false`.
- [ ] **Step 2:** run the two specs → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** specs PASS; `npx jest src/modules/content-engine/application/media-audio-check` PASS.
- [ ] **Step 5: Commit** `feat(engine): optional Gemini voice check for prepared clips`

### Task 4: Mac service prepares clips (speech detection + cut + upload)

**Files:**
- Modify: `ai/scripts/fetch_youtube_audio.py`
- Test: `ai/scripts/test_fetch_youtube_audio.py`

**Interfaces:**
- Consumes: Task 2 routes and the pending item shape.
- Produces (Python):
  - `PREPARE_SECONDS = 180`, `CLIP_SECONDS = 8`, `LEAD_SECONDS = 0.3`, `MIN_SPEECH_SECONDS = 2.0`, `MIN_CLIP_SECONDS = 3.0`, `MAX_PREPARED = 3`, `NO_SPEECH_NOTE = "ما لقيت كلام"`.
  - `choose_clip_start(segments: list[dict]) -> float | None` — segments `{"start","end","text"}`; first with `end-start >= 2.0` and a word (`re.search(r"\w", text)`); returns `max(0.0, start - 0.3)`.
  - `fetch_audio(ytdlp, video_id, start_seconds, folder, end_seconds=None)` — `end_seconds` given → section `0-end_seconds` at 96 kbps (existing behaviour unchanged when absent).
  - `ensure_whisper() -> str` — installs `faster-whisper` into `VENV` once (no upgrade each run; reinstall only if `import faster_whisper` fails), returns the venv python path.
  - `speech_segments(python: str, paths: list[Path]) -> dict[str, list[dict]]` — runs `[python, this_script, "--speech-segments", *paths]` (timeout 600 s), parses JSON stdout `{path: [segments]}`.
  - `--speech-segments` mode in `main`: imports `faster_whisper.WhisperModel(os.environ.get("AKWAAN_WHISPER_MODEL","small"), device="cpu", compute_type="int8")` once, transcribes each file with `vad_filter=True`, prints JSON, exits 0. Prints per-file seconds to stderr.
  - `cut_clip(source: Path, start: float, target: Path) -> float` — ffmpeg `-ss start -t 8 -i source -ac 1 -b:a 96k`; returns the clip length via ffprobe; a cut shorter than `MIN_CLIP_SECONDS` returns 0 and is not uploaded.
  - `prepare_pass(api, token, ytdlp_of, whisper_of, skipped: set, quiet: bool) -> tuple[int, int]` — GET `/admin/content-engine/pending-voice-preparations`; per item: fetch up to 3 videos (window 0–180 s), one `speech_segments` call for all files of the item, cut + upload each clip with `rank` = video's index, transcript = first 120 chars of the chosen segment text; failures/no speech → note; then POST `…/prepared-clips/done` with notes. A 409 on any POST stops that item silently (owner chose meanwhile). Items failing locally are added to `skipped` by `(candidateId, slotKey, expectedMediaReviewRevision)`.
  - The watch loop runs `run_pass` (chosen clips first) then `prepare_pass` each interval; the single run (no `--watch`) does both; `--dry-run` also lists items waiting for preparation. Docstring gains the preparation paragraph and the env var.
- [ ] **Step 1: Write failing tests** (unittest, `FakeApi`, subprocess mocked): `choose_clip_start` → `[{start:1,end:2,text:"hi"},{start:5,end:9,text:"Boy!"}]` gives `4.7`; `[{start:0.1,end:3,text:"..."}]` gives `None` (no word) — and `start 0.1` with words gives `0.0`; `prepare_pass` with one item, 2 videos, segments for the first only → one upload to `…/prepared-clips` with fields `rank=0`, `startSeconds`, `seconds`, `derivedFromUrl`, then `done` with notes `[{"videoId": second, "note": "ما لقيت كلام"}]`; a 409 on upload → no `done` call and no exception; `fetch_audio(..., end_seconds=180)` passes `*0-180`.
- [ ] **Step 2:** `cd ai/scripts && python3 -m unittest test_fetch_youtube_audio -v` → new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command → all PASS (old tests included).
- [ ] **Step 5: Commit** `feat(fetch-service): prepare voice clips with local Whisper`

### Task 5: Admin — voice review mode

**Files:**
- Modify: `frontend/src/features/content-engine-review/types.ts`, `api.ts`
- Create: `frontend/src/features/content-engine-review/voice-clip-review-queue.ts`, `voice-clip-review.tsx`
- Modify: `frontend/src/features/content-engine-review/batch-quick-review.tsx` (entry button + mode switch)
- Test: `frontend/src/test/voice-clip-review-queue.test.ts`, `frontend/src/test/voice-clip-review.test.tsx`

**Interfaces:**
- Consumes: Task 2 slot fields and `choose` route; existing `api.bulkApproveAndPublishCandidates`, `api.rejectCandidate`, `rejectionBody`, `YoutubeAudioSuggestion`, `getMediaUrl`.
- Produces:
  - types: `CandidatePreparedClip` (`videoId, downloadUrl, rank, startSeconds, seconds, transcript?, voiceOk?, checkNote?, audioUrl`), slot `preparedClips?`, `preparation?: { finishedAt: string; notes: {videoId: string; note: string}[] } | null`.
  - `api.choosePreparedClip(candidateId: string, slotKey: string, body: { expectedMediaReviewRevision: number; audioUrl: string }): Promise<ReviewCandidate>`.
  - `voiceReviewQueue(candidates: ReviewCandidate[]): Array<{ candidate: ReviewCandidate; slot: CandidateMediaSlot; state: "ready" | "preparing" | "manual" }>` — pending, unpublished candidates with an audio slot that has no asset and at least one YouTube suggestion; `ready` = has prepared clips; `preparing` = no clips, no `preparation`; `manual` = preparation finished with no clips. Order: ready, then preparing, then manual; stable within a group.
  - `<VoiceClipReview candidates onChanged onClose />`.
- Screen: one question full width; counter `{i+1}/{n}`; prompt and answer (`answerOf` logic — export the existing helper from `batch-quick-review.tsx` rather than copy it); `<audio autoPlay>` of the current prepared clip (`getMediaUrl(audioUrl)`); badge: `voiceOk === true` → «✓ صوت شخصية», `false` → «⚠ ${checkNote ?? "يمكن مو صوت شخصية"}», absent → «ما تأكدنا»; transcript under it; «مقطع {k}/{m}».
  - Keys (ignored when the event target is an input/textarea/select or contenteditable; `preventDefault` for handled keys): **Enter** choose clip then `bulkApproveAndPublishCandidates([{candidateId, expectedRevision: reviewRevision, mediaReviewRevision: <returned>, approveComposerMedia: true}])` then next question; **ArrowRight** next prepared clip (wraps); **Space** replay from 0; **x/X** reject with `rejectionBody(reviewRevision, "LOW_QUALITY", "ما فيه مقطع صوت صالح")` then next; **ArrowLeft** previous question.
  - `preparing` item shows «يتجهّز…» and is not autoplayed; `manual` item shows «ما لقينا مقطع جاهز — اختر من النتائج» and the list open.
  - «خيارات ثانية» toggles today's result list for the slot (the same `YoutubeAudioSuggestion` + choose flow the batch card uses — lift `chooseAudio` into a shared helper only if needed; behaviour unchanged).
  - Errors show inline in Arabic (`messageOf`), and do not advance.
  - Polls `onChanged` every 8 s while any item is `preparing`.
  - Entry: in `BatchQuickReview` header, when `voiceReviewQueue(pending).length > 0`, a button «راجع الأصوات ({n})» opens the mode; «رجوع» (and Escape) returns.
- [ ] **Step 1: Write failing tests:** queue ordering and the three states (incl. a slot with asset excluded); component: Enter calls `choosePreparedClip` with the first clip's `audioUrl` and revision, then bulk approve with the returned `mediaReviewRevision`, then shows question 2; ArrowRight switches audio src to clip 2; `x` calls `rejectCandidate`; key pressed inside an input does nothing; `voiceOk:false` shows the note; `preparing` shows «يتجهّز…».
- [ ] **Step 2:** `cd frontend && npx vitest run src/test/voice-clip-review-queue.test.ts src/test/voice-clip-review.test.tsx` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same → PASS; `npx vitest run src/test/batch-quick-review-audio.test.tsx` PASS; `npx tsc --noEmit` and `npm run lint` clean for touched files.
- [ ] **Step 5: Commit** `feat(admin): voice clip review mode with keyboard keys`

### Task 6: Measure, price, hand-over (controller, not a subagent)

- [ ] Whisper timing on this Mac: one-off script `ai/workbench/scripts/measure_whisper.py` runs `--speech-segments` on 3 real 180 s windows fetched with the venv's yt-dlp; record seconds per clip (model load separate). If `small` > 10 s per clip, switch default to `base` and re-measure.
- [ ] Gemini price: read OpenRouter's public model list for the configured audio model (`google/gemini-3.8-flash`); compute per clip = 8 s × 32 audio tokens/s × audio price + ~350 prompt tokens × text price + output (thinking + reply, measured) × output price. At most 2 real calls, each reported with its cost.
- [ ] Full backend unit suite for content-engine, frontend vitest suite, Python tests; integration suite (if run) one at a time.
- [ ] Whole-branch review, merge `origin/main`, PR to `staging` (not merged).
