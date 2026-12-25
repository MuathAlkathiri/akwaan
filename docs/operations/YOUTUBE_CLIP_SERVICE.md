# YouTube clips: who hears, who fetches, who cuts

YouTube refuses the API host's downloads, so the work is split:

1. **Search** — the engine searches YouTube for the slot, as before. Pinned
   clips and store previews still come first where they are used.
2. **Listen** — `YoutubeListenService` sends up to three results to Gemini by
   link. It names the original recording and where the clip starts and ends. An
   answer that is unsure, not one of the results, or outside the recording is
   dropped, and the slot keeps its suggestions for a reviewer.
3. **Fetch** — `ai/scripts/fetch_youtube_audio.py` on the owner's Mac downloads
   the recording once (kept for a day), cuts a short window around the clip and
   uploads only that.
4. **Cut** — the server makes the exact cut and checks it. The clip waits for the
   owner; nothing the engine chose is approved by itself.
5. **Move** — in Admin the start and end can be changed. The slot waits again,
   and cannot be approved until the new clip has arrived.

## Turning listening on (paid)

Off unless both are set on the API service:

- `ENGINE_YOUTUBE_LISTEN_API_KEY` — a Google AI Studio key of a project with
  billing on.
- a price for the model in `ENGINE_MODEL_PRICING`, added to what is there:
  `"gemini/gemini-3.8-flash":{"inputMicrosPerMillion":5625000,"outputMicrosPerMillion":28125000}`.
  This is the price until 2026-12-31; from 2027-01-01 both numbers double.

Each question reserves its cost from the batch, month and autopilot limits like
any other model call: about 0.19 SAR for three five-minute songs, up to about
0.5 SAR for long طرب recordings. These are estimates from the published price.
Google's reading of YouTube links is a preview feature and may change.

Voice questions: when listening picks a line, the clip goes straight to the
fetch step. The prepared-clips path (Whisper on the Mac) stays as the fallback.

## Linking a machine

Once for each API, on the machine that will fetch:

```bash
python3 ai/scripts/fetch_youtube_audio.py --api https://akwaan-api.onrender.com --link
```

It keeps a token in the macOS Keychain and prints a code. Paste the code in
Admin → محرك المحتوى → «خدمة المقاطع», then start the service:

```bash
python3 ai/scripts/fetch_youtube_audio.py --api https://akwaan-api.onrender.com --install-service
```

Leave `--api` out for staging. The server stores only the code (the token's
SHA-256). The token has no expiry and opens only the routes of
`ContentEngineMediaFetchController`: the two waiting lists, the upload of a clip
that a slot is waiting for, the prepared voice clips and the failure report.
«ألغِ الربط» stops it at once; linking again replaces it.

## When clips do not arrive

Admin says why: not linked, never came, stopped answering (15 minutes without a
check-in), or refused. The log is `~/Library/Logs/akwaan-youtube-fetch*.log`.

- A changed question (409) is read again and the same clip resent.
- An outage is tried again after 1, 2, 4… minutes, six times in all; then the
  question stops waiting and says why.
- A refused token (401/403) blames no clip: link the machine again.
