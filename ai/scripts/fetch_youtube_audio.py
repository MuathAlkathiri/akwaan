#!/usr/bin/env python3
"""Bring the YouTube clips a reviewer chose in Admin, and send them up.

The API host is refused YouTube's media, so the Content Engine only searches
there. The engine or a reviewer picks a result on the candidate; this tool, run
on the owner's machine, reads the waiting list, fetches each recording's sound
with yt-dlp and uploads it to the candidate's slot. The server cuts the clip.
When the clip's exact start and length are known, the whole recording is kept
here for a day and only a short window around the clip goes up, so moving a
clip by a second takes a moment.

    python3 ai/scripts/fetch_youtube_audio.py --link     # once: see below
    python3 ai/scripts/fetch_youtube_audio.py            # staging
    python3 ai/scripts/fetch_youtube_audio.py --dry-run  # list only
    python3 ai/scripts/fetch_youtube_audio.py --install-service    # watch in the background
    python3 ai/scripts/fetch_youtube_audio.py --uninstall-service
    # production, beside staging's service (its own label, log and token):
    python3 ai/scripts/fetch_youtube_audio.py --api https://akwaan-api.onrender.com --link
    python3 ai/scripts/fetch_youtube_audio.py --api https://akwaan-api.onrender.com --install-service

Each API gets its own background service: staging keeps the original label
and log, any other API's label and log carry its host, so installing or
removing one never touches another.

`--link` makes this machine's own token for one API, keeps it in the macOS
Keychain (account `akwaan`) and prints a code to paste in Admin («خدمة
المقاطع»). The code is not the token and opens nothing. The token does not
expire, opens only the few routes this tool uses, and stops the moment an
Admin revokes it. An Admin sign-in token also works, from AKWAAN_ADMIN_TOKEN or
another Keychain item (`--keychain-service`). No token is ever printed.

yt-dlp lives in its own virtualenv under ~/.cache/akwaan and is upgraded on
every run, because an old yt-dlp stops working against YouTube within weeks.
Needs ffmpeg and node.

It also prepares voice clips. For each voice question waiting in Admin
(`pending-voice-preparations`) it fetches the first 180 s of the top 3
YouTube results, finds where someone starts speaking with faster-whisper,
run locally on the CPU (int8), cuts an 8 s clip from just before it with
ffmpeg and uploads it as a prepared clip; a result without speech is noted
«ما لقيت كلام». Then it tells the server the slot is done. Chosen clips are
fetched first on every pass; a failed preparation never stops them.
faster-whisper is installed once into the same virtualenv. The model is
AKWAAN_WHISPER_MODEL, default `small`. The installed LaunchAgent does not pass
AKWAAN_WHISPER_MODEL, so the background service always uses `small`; another
model applies only to a run started by hand with it set.
If the whole slot fails here (Whisper, disk), the slot is told it is done with
«ما قدرت أجهّز» for each result, so Admin offers the manual pick instead of
waiting. An API without the preparation route (404) is quietly skipped.

A service installed before this change keeps running the old copy: install
it again (the --install-service commands above, for staging and for
production) to pick up the preparation.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

DEFAULT_API = "https://akwaan-api-staging.onrender.com"
KEYCHAIN_ACCOUNT = "akwaan"
VENV = Path.home() / ".cache" / "akwaan" / "yt-dlp-venv"
#: Whole recordings, kept for a day so a clip can be moved without a new download.
RECORDINGS = Path.home() / ".cache" / "akwaan" / "recordings"
KEPT_RECORDINGS = 8
KEEP_RECORDING_SECONDS = 24 * 3600
VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
#: With no start from the reviewer the server listens for the voice in this much.
DEFAULT_SECONDS = 150
#: A clip plus room around the reviewer's start.
AFTER_START_SECONDS = 60
MAX_END_SECONDS = 600
#: A later start than the whole opening can reach is fetched as a window that
#: begins this long before it: one clip, so a start near the video's end still
#: leaves room to cut a whole one.
LATE_LEAD_SECONDS = 15
#: Refusals of an upload that sending the same file again cannot change.
FINAL_UPLOAD_STATUSES = (413, 422)
#: The server turning this machine away: no clip is to blame.
REFUSED_STATUSES = (401, 403)
#: The candidate moved on while the clip was on its way: read again, send again.
CONFLICT_TRIES = 3
#: An outage is tried again after 1, 2, 4… minutes, this many times in all.
MAX_TRIES = 6
RETRY_SECONDS = 60
#: An exact clip goes up with this much around it; the server makes the cut.
WINDOW_ROOM_SECONDS = 1
#: The upload route takes 5 MB.
MAX_UPLOAD_BYTES = 5 * 1024 * 1024

# Voice preparation: clips cut on this Mac for voice questions waiting in Admin.
#: Only the opening of each result is fetched and searched for speech.
PREPARE_SECONDS = 180
CLIP_SECONDS = 8
#: The clip begins this long before the speech does.
LEAD_SECONDS = 0.3
#: The first segment at least this long, with a word in it, is the voice.
MIN_SPEECH_SECONDS = 2.0
#: A cut shorter than this (speech near the end of a short video) is no clip.
MIN_CLIP_SECONDS = 3.0
#: Results prepared per slot, best first.
MAX_PREPARED = 3
#: Slots prepared per watch pass: chosen clips are fetched between them.
PREPARE_PER_PASS = 1
NO_SPEECH_NOTE = "ما لقيت كلام"
FETCH_FAILED_NOTE = "ما قدرت أجيب المقطع"
#: The whole slot failed on this Mac (Whisper, disk): the slot turns manual.
PREPARE_FAILED_NOTE = "ما قدرت أجهّز"
PENDING_PREPARATIONS_PATH = "/admin/content-engine/pending-voice-preparations"
#: The server refusing a prepared clip: the owner chose meanwhile, the
#: revision moved or the slot was filled (409), or not a suggestion (400).
PREPARATION_STOP_STATUSES = (400, 409)
TRANSCRIPT_CHARS = 120


def is_video_id(value: object) -> bool:
    return isinstance(value, str) and bool(VIDEO_ID.match(value))


def plan_section(start_seconds: int | None) -> tuple[int, int, int]:
    """(first second, end second, kbps) of the part to fetch.

    An early start fetches from zero, at a lower bitrate the longer it runs,
    to stay inside the upload limit. A late one (طرب songs sing after many
    minutes) fetches only a window around it, and the upload says where the
    window begins.
    """
    if start_seconds is not None and start_seconds + AFTER_START_SECONDS > MAX_END_SECONDS:
        return start_seconds - LATE_LEAD_SECONDS, start_seconds + AFTER_START_SECONDS, 96
    end = DEFAULT_SECONDS
    if start_seconds is not None:
        end = max(DEFAULT_SECONDS, start_seconds + AFTER_START_SECONDS)
    return 0, end, (96 if end <= 380 else 64)


def plan_window(start_seconds: float, duration_seconds: float) -> tuple[int, int]:
    """(first second, whole seconds) of the window that holds an exact clip."""
    first = max(0, int(start_seconds) - WINDOW_ROOM_SECONDS)
    last = -int(-(start_seconds + duration_seconds + WINDOW_ROOM_SECONDS) // 1)
    return first, last - first


class FetchFailure(RuntimeError):
    """The clip cannot be brought; `reason` is what the slot is told."""

    def __init__(self, message: str, reason: str = "LOCAL_FETCH_FAILED"):
        super().__init__(message)
        self.reason = reason


class ApiError(RuntimeError):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


def multipart(fields: dict[str, str], filename: str, data: bytes) -> tuple[bytes, str]:
    boundary = uuid.uuid4().hex
    parts: list[bytes] = []
    for name, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode()
        )
    parts.append(
        (
            f'--{boundary}\r\nContent-Disposition: form-data; name="asset"; filename="{filename}"\r\n'
            "Content-Type: audio/mpeg\r\n\r\n"
        ).encode()
        + data
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def host_slug(api: str) -> str:
    host = re.sub(r"^https?://", "", api.rstrip("/")).split("/")[0]
    return re.sub(r"[^a-z0-9]+", "-", host.lower()).strip("-")


def keychain_service_of(api: str) -> str:
    """The Keychain item that holds this machine's token for one API."""
    name = "staging" if api.rstrip("/") == DEFAULT_API else host_slug(api)
    return f"akwaan-{name}-fetch-token"


def link(api: str, service: str) -> None:
    """Make this machine's token for one API and print the code Admin needs."""
    token = "akf_" + secrets.token_urlsafe(32)
    # Typed to `security`, not passed to it: a command line is public here.
    subprocess.run(
        ["security", "-i"],
        input=f"add-generic-password -U -a {KEYCHAIN_ACCOUNT} -s {service} -w {token}\n",
        capture_output=True,
        text=True,
    )
    kept = subprocess.run(
        ["security", "find-generic-password", "-a", KEYCHAIN_ACCOUNT, "-s", service, "-w"],
        capture_output=True,
        text=True,
    )
    if kept.returncode != 0 or kept.stdout.strip() != token:
        raise SystemExit("The Keychain did not keep the token; nothing was linked.")
    print(f"Token kept in the Keychain as '{service}' for {api}.")
    print("Paste this code in Admin, under «خدمة المقاطع»:")
    print(hashlib.sha256(token.encode()).hexdigest())


def read_token(service: str) -> str:
    token = os.environ.get("AKWAAN_ADMIN_TOKEN", "").strip()
    if token:
        return token
    found = subprocess.run(
        ["security", "find-generic-password", "-a", KEYCHAIN_ACCOUNT, "-s", service, "-w"],
        capture_output=True,
        text=True,
    )
    token = found.stdout.strip()
    if found.returncode != 0 or not token:
        raise SystemExit(
            f"No token in the Keychain as '{service}': run this script with --link and paste the code in Admin."
        )
    return token


def call(api: str, token: str, method: str, path: str, body: bytes | None = None, content_type: str | None = None):
    request = urllib.request.Request(f"{api}{path}", data=body, method=method)
    request.add_header("Authorization", f"Bearer {token}")
    if content_type:
        request.add_header("Content-Type", content_type)
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            return json.loads(response.read().decode() or "{}")
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")[:400]
        raise ApiError(error.code, f"{method} {path} -> {error.code}: {detail}") from None


def newest_python() -> str:
    for name in ("python3.14", "python3.13", "python3.12", "python3.11", "python3.10"):
        for folder in ("/opt/homebrew/bin", "/usr/local/bin"):
            if Path(folder, name).exists():
                return str(Path(folder, name))
        found = shutil.which(name)
        if found:
            return found
    raise SystemExit("yt-dlp needs Python 3.10 or newer (brew install python).")


def ensure_ytdlp() -> str:
    """The venv's yt-dlp, upgraded. An upgrade that fails offline keeps the old one."""
    binary = VENV / "bin" / "yt-dlp"
    if not (VENV / "bin" / "pip").exists():
        VENV.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run([newest_python(), "-m", "venv", str(VENV)], check=True)
    upgraded = subprocess.run(
        [str(VENV / "bin" / "pip"), "install", "--quiet", "--upgrade", "yt-dlp[default]"],
        capture_output=True,
        text=True,
    )
    if upgraded.returncode != 0 and not binary.exists():
        raise SystemExit(f"Could not install yt-dlp: {upgraded.stderr.strip()[-300:]}")
    return str(binary)


def ensure_whisper() -> str:
    """The venv's python, with faster-whisper installed once (never upgraded)."""
    python = VENV / "bin" / "python"
    if not python.exists():
        VENV.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run([newest_python(), "-m", "venv", str(VENV)], check=True)

    def importable() -> bool:
        return subprocess.run([str(python), "-c", "import faster_whisper"], capture_output=True).returncode == 0

    if importable():
        return str(python)
    installed = subprocess.run(
        [str(VENV / "bin" / "pip"), "install", "--quiet", "faster-whisper"], capture_output=True, text=True
    )
    if installed.returncode != 0 or not importable():
        raise RuntimeError(f"could not install faster-whisper: {(installed.stderr or '').strip()[-300:]}")
    return str(python)


def usable_segment(segments: list[dict]) -> dict | None:
    """The first segment long enough, with a word in it."""
    for segment in segments:
        if segment["end"] - segment["start"] >= MIN_SPEECH_SECONDS and re.search(r"\w", segment.get("text") or ""):
            return segment
    return None


def choose_clip_start(segments: list[dict]) -> float | None:
    """Where the clip begins: just before the first real speech, or None."""
    segment = usable_segment(segments)
    if segment is None:
        return None
    return max(0.0, segment["start"] - LEAD_SECONDS)


def first_speech(model, samples) -> list[dict]:
    """Segments up to and including the first usable one.

    Whisper's segments are lazy: stopping there takes seconds, a whole
    transcription of the window takes most of a minute.
    """
    found: list[dict] = []
    segments, _info = model.transcribe(samples, vad_filter=True)
    for segment in segments:
        found.append({"start": float(segment.start), "end": float(segment.end), "text": segment.text})
        if usable_segment(found[-1:]):
            break
    return found


def decode_samples(path: str):
    """16 kHz mono float samples, decoded by ffmpeg (PyAV crashes in this venv)."""
    import numpy

    decoded = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True,
        timeout=300,
    )
    if decoded.returncode != 0:
        raise RuntimeError(f"ffmpeg: {decoded.stderr.decode(errors='replace').strip()[-200:]}")
    return numpy.frombuffer(decoded.stdout, dtype=numpy.float32)


def transcribe_files(paths: list[str]) -> dict[str, list[dict]]:
    """The `--speech-segments` mode, run inside the whisper venv."""
    from faster_whisper import WhisperModel

    model = WhisperModel(os.environ.get("AKWAAN_WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    found: dict[str, list[dict]] = {}
    for path in paths:
        began = time.time()
        try:
            found[path] = first_speech(model, decode_samples(path))
        except Exception as error:  # one unreadable file is no speech, not a lost item
            print(f"  {Path(path).name}: {str(error)[:200]}", file=sys.stderr, flush=True)
            found[path] = []
        print(f"  {Path(path).name}: {time.time() - began:.1f}s", file=sys.stderr, flush=True)
    return found


def speech_segments(python: str, paths: list[Path]) -> dict[str, list[dict]]:
    """{path: segments} from this script's `--speech-segments` mode in the whisper venv."""
    result = subprocess.run(
        [python, str(Path(__file__).resolve()), "--speech-segments", *[str(path) for path in paths]],
        capture_output=True,
        text=True,
        timeout=600,
    )
    if result.returncode != 0:
        last = ((result.stderr or "").strip().splitlines() or ["no output"])[-1]
        raise RuntimeError(f"speech detection: {last[:300]}")
    # The JSON is the last line; a library may print above it.
    lines = (result.stdout or "").strip().splitlines()
    return json.loads(lines[-1]) if lines else {}


def duration_of(file: Path) -> float:
    probed = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(file)],
        capture_output=True,
        text=True,
        timeout=60,
    )
    try:
        return float((probed.stdout or "").strip())
    except ValueError:
        return 0.0


def cut_clip(source: Path, start: float, target: Path) -> float:
    """Cut CLIP_SECONDS from `start`; its length, or 0 when too short to use."""
    subprocess.run(
        [
            "ffmpeg", "-nostdin", "-v", "error", "-y",
            "-ss", f"{start:g}", "-t", str(CLIP_SECONDS), "-i", str(source),
            "-ac", "1", "-b:a", "96k", str(target),
        ],
        capture_output=True,
        check=True,
        timeout=120,
    )
    seconds = duration_of(target)
    return seconds if seconds >= MIN_CLIP_SECONDS else 0


def fetch_audio(
    ytdlp: str, video_id: str, start_seconds: int | None, folder: Path, end_seconds: int | None = None
) -> tuple[Path, int]:
    """(the file, the second of the video it begins at).

    `end_seconds` fetches the opening up to it instead (voice preparation).
    """
    if end_seconds is not None:
        first, end, kbps = 0, end_seconds, 96
    else:
        first, end, kbps = plan_section(start_seconds)
    target = folder / f"{video_id}.mp3"
    result = subprocess.run(
        [
            ytdlp,
            "--no-warnings",
            "--no-playlist",
            "--js-runtimes",
            "node",
            "-f",
            "bestaudio/best",
            "--download-sections",
            f"*{first}-{end}",
            # The video's length, to tell a start past its end from other failures.
            "--print",
            "video:%(duration)s",
            "--no-simulate",
            "-x",
            "--audio-format",
            "mp3",
            "--audio-quality",
            f"{kbps}K",
            "-o",
            str(folder / f"{video_id}.%(ext)s"),
            f"https://www.youtube.com/watch?v={video_id}",
        ],
        capture_output=True,
        text=True,
        timeout=600,
    )
    length = (result.stdout or "").strip().split(".")[0]
    if first and length.isdigit() and start_seconds >= int(length):
        raise FetchFailure(
            f"start {start_seconds}s is past the end of the video ({length}s)", "START_BEYOND_RECORDING"
        )
    if result.returncode != 0 or not target.exists():
        last = (result.stderr.strip().splitlines() or ["no output"])[-1]
        raise RuntimeError(f"yt-dlp: {last[:300]}")
    if target.stat().st_size > MAX_UPLOAD_BYTES:
        raise RuntimeError(f"file is {target.stat().st_size} bytes, over the 5 MB upload limit")
    return target, first


def forget_old_recordings() -> None:
    """Keep the newest few of the last day; a part file of a dead run goes too."""
    files = sorted(RECORDINGS.iterdir(), key=lambda file: file.stat().st_mtime, reverse=True)
    for index, file in enumerate(files):
        if index >= KEPT_RECORDINGS or time.time() - file.stat().st_mtime > KEEP_RECORDING_SECONDS:
            file.unlink(missing_ok=True)


def whole_recording(ytdlp: str, video_id: str) -> Path:
    """The video's sound as YouTube has it, downloaded once and kept for a day."""
    RECORDINGS.mkdir(parents=True, exist_ok=True)
    for kept in RECORDINGS.glob(f"{video_id}.*"):
        if time.time() - kept.stat().st_mtime <= KEEP_RECORDING_SECONDS:
            return kept
    # Beside the cache, then moved in: another service never sees half a file.
    with tempfile.TemporaryDirectory(prefix="akwaan-rec-") as temp:
        result = subprocess.run(
            [
                ytdlp,
                "--no-warnings",
                "--no-playlist",
                "--js-runtimes",
                "node",
                "-f",
                "bestaudio/best",
                # A file's age here is how long ago it was fetched.
                "--no-mtime",
                "-o",
                str(Path(temp) / f"{video_id}.%(ext)s"),
                f"https://www.youtube.com/watch?v={video_id}",
            ],
            capture_output=True,
            text=True,
            timeout=900,
        )
        found = [file for file in Path(temp).glob(f"{video_id}.*") if file.suffix != ".part"]
        if result.returncode != 0 or not found:
            last = (result.stderr.strip().splitlines() or ["no output"])[-1]
            raise RuntimeError(f"yt-dlp: {last[:300]}")
        target = RECORDINGS / found[0].name
        shutil.move(str(found[0]), str(target))
    forget_old_recordings()
    return target


def cut_window(source: Path, first: int, seconds: int, target: Path) -> float:
    """Cut `seconds` from `first` as MP3; how long the cut really is."""
    subprocess.run(
        [
            "ffmpeg", "-nostdin", "-v", "error", "-y",
            "-ss", str(first), "-t", str(seconds), "-i", str(source),
            "-vn", "-b:a", "160k", str(target),
        ],
        capture_output=True,
        timeout=300,
    )
    return duration_of(target) if target.exists() else 0.0


def fetch_exact(ytdlp: str, item: dict, folder: Path) -> tuple[Path, int]:
    """(a short file that holds the clip, the second of the video it begins at)."""
    start, duration = float(item["startSeconds"]), float(item["durationSeconds"])
    first, seconds = plan_window(start, duration)
    source = whole_recording(ytdlp, item["videoId"])
    target = folder / f"{item['videoId']}-window.mp3"
    if first + cut_window(source, first, seconds, target) <= start:
        raise FetchFailure(f"start {start:g}s is past the end of the video", "START_BEYOND_RECORDING")
    return target, first


def report_failure(api: str, token: str, item: dict, error: Exception) -> bool:
    """Take the slot out of waiting, so Admin says why and offers a new choice.

    False when the server could not be told: the slot still waits.
    """
    body = json.dumps(
        {
            "expectedMediaReviewRevision": item.get("expectedMediaReviewRevision"),
            "downloadUrl": item.get("downloadUrl"),
            "reason": getattr(error, "reason", "LOCAL_FETCH_FAILED"),
            "detail": str(error)[:300],
        }
    ).encode()
    try:
        call(
            api,
            token,
            "POST",
            f"/admin/content-engine/candidates/{item['candidateId']}/media/{item['slotKey']}/fetch-failure",
            body,
            "application/json",
        )
        return True
    except Exception as unreported:
        # 409: the slot already stopped waiting, or it changed and is listed again.
        if getattr(unreported, "status", None) == 409:
            return True
        print(f"  could not tell the server: {str(unreported)[:200]}", flush=True)
        return False


SERVICE_LABEL = "com.akwaan.youtube-fetch"
SERVICE_HOME = Path.home() / "Library" / "Application Support" / "akwaan"
LAUNCH_AGENTS = Path.home() / "Library" / "LaunchAgents"
LOGS = Path.home() / "Library" / "Logs"


def service_paths(api: str) -> dict:
    """The background service's label, plist, log and script copy for one API.

    Staging (the default API) keeps the names it was first installed under, so
    an existing service is not orphaned. Any other API is told apart by its
    host, so a production service runs beside staging's instead of replacing it.
    """
    suffix = "" if api.rstrip("/") == DEFAULT_API else "." + host_slug(api)
    label = SERVICE_LABEL + suffix
    tail = suffix.replace(".", "-")
    return {
        "label": label,
        "plist": LAUNCH_AGENTS / f"{label}.plist",
        "log": LOGS / f"akwaan-youtube-fetch{tail}.log",
        "script": SERVICE_HOME / f"fetch_youtube_audio{tail.replace('-', '_')}.py",
    }
#: A yt-dlp upgrade is checked this often while watching, not on every pass.
UPGRADE_EVERY_SECONDS = 6 * 3600


def attempt_key(item: dict) -> tuple:
    """What was tried: choosing again, or another start or end, is a new attempt."""
    return tuple(item.get(key) for key in ("candidateId", "slotKey", "downloadUrl", "startSeconds", "durationSeconds"))


def waiting_fetches(api: str, token: str) -> list:
    return call(api, token, "GET", "/admin/content-engine/pending-media-fetches").get("data", [])


class NoLongerWaiting(Exception):
    """The slot was filled, decided or given another choice meanwhile."""


def send_recording(api: str, token: str, item: dict, audio: Path, section_start: int) -> None:
    """Upload to the slot. Refused as out of date, look at the slot again and resend."""
    revision = item["expectedMediaReviewRevision"]
    for attempt in range(1, CONFLICT_TRIES + 1):
        fields = {"expectedMediaReviewRevision": str(revision), "derivedFromUrl": item["downloadUrl"]}
        if section_start:
            fields["sectionStartSeconds"] = str(section_start)
        body, content_type = multipart(fields, audio.name, audio.read_bytes())
        path = f"/admin/content-engine/candidates/{item['candidateId']}/media/{item['slotKey']}/asset"
        try:
            call(api, token, "POST", path, body, content_type)
            return
        except ApiError as error:
            if error.status != 409 or attempt == CONFLICT_TRIES:
                raise
        now = next((one for one in waiting_fetches(api, token) if attempt_key(one) == attempt_key(item)), None)
        if now is None:
            raise NoLongerWaiting()
        revision = now["expectedMediaReviewRevision"]


def try_later(retries: dict, key: tuple) -> bool:
    """Books another try, each after a longer wait; False when they are used up."""
    tries = retries.get(key, (0, 0.0))[0] + 1
    retries[key] = (tries, time.time() + RETRY_SECONDS * 2 ** (tries - 1))
    return tries < MAX_TRIES


def run_pass(
    api: str, token: str, ytdlp_of, skipped: set, quiet: bool, retries: dict | None = None
) -> tuple[int, int]:
    """Fetch and upload everything waiting once. Returns (attached, failed).

    A clip ends in one of three ways: it is attached, the slot is told why not,
    or it is tried again later (`retries`). It never just stops.
    """
    retries = {} if retries is None else retries
    waiting = [
        item
        for item in waiting_fetches(api, token)
        if attempt_key(item) not in skipped and retries.get(attempt_key(item), (0, 0.0))[1] <= time.time()
    ]
    if not waiting:
        if not quiet:
            print("Nothing is waiting.")
        return 0, 0
    print(f"{len(waiting)} clip(s) waiting on {api}", flush=True)
    done = failed = 0
    with tempfile.TemporaryDirectory(prefix="akwaan-yt-") as temp:
        for item in waiting:
            label = item.get("song") or item.get("title") or item.get("candidateId")
            key = attempt_key(item)
            uploading = False
            try:
                if not is_video_id(item.get("videoId")):
                    raise RuntimeError("not a YouTube video id")
                start = item.get("startSeconds")
                if start is not None and item.get("durationSeconds") is not None:
                    audio, section_start = fetch_exact(ytdlp_of(), item, Path(temp))
                else:
                    audio, section_start = fetch_audio(
                        ytdlp_of(), item["videoId"], None if start is None else int(start), Path(temp)
                    )
                uploading = True
                send_recording(api, token, item, audio, section_start)
                audio.unlink(missing_ok=True)
                retries.pop(key, None)
                done += 1
                print(f"  ok      {label}", flush=True)
            except NoLongerWaiting:
                print(f"  left    {label} (chosen or decided meanwhile)", flush=True)
            except Exception as error:  # one bad clip never stops the rest
                status = getattr(error, "status", None)
                if status in REFUSED_STATUSES:
                    raise
                failed += 1
                print(f"  FAILED  {label}: {error}", flush=True)
                # An upload lost to a deploy or the network is not the clip's fault.
                if uploading and status not in FINAL_UPLOAD_STATUSES and try_later(retries, key):
                    continue
                # Not sent again as it is: the same recording fails the same way.
                if report_failure(api, token, item, error) or not try_later(retries, key):
                    skipped.add(key)
    return done, failed


def preparation_key(item: dict) -> tuple:
    """A slot is prepared again only once its revision moves."""
    return (item.get("candidateId"), item.get("slotKey"), item.get("expectedMediaReviewRevision"))


class PreparationStopped(Exception):
    """The server refused the slot (409/400): leave it, without `done`."""


def prepare_item(api: str, token: str, item: dict, ytdlp_of, whisper_of, folder: Path) -> tuple[int, bool]:
    """Prepare one slot. Returns (clips uploaded, whether anything failed here)."""
    # A broken install fails here, before minutes of fetching.
    whisper = whisper_of()
    base = prepared_clips_path(item)
    revision = item["expectedMediaReviewRevision"]
    notes: list[dict] = []
    fetched: list[tuple[int, dict, Path]] = []
    failed_here = False
    for rank, video in enumerate((item.get("videos") or [])[:MAX_PREPARED]):
        video_id = video.get("videoId")
        try:
            if not is_video_id(video_id):
                raise RuntimeError("not a YouTube video id")
            audio, _ = fetch_audio(ytdlp_of(), video_id, None, folder, end_seconds=PREPARE_SECONDS)
            fetched.append((rank, video, audio))
        except Exception as error:
            failed_here = True
            print(f"    {video_id}: {str(error)[:200]}", flush=True)
            notes.append({"videoId": str(video_id)[:64], "note": FETCH_FAILED_NOTE})

    segments = speech_segments(whisper, [audio for _, _, audio in fetched]) if fetched else {}

    uploaded = 0
    # One at a time: the server writes the whole slot, so parallel uploads could lose a clip.
    for rank, video, audio in fetched:
        found = segments.get(str(audio), [])
        start = choose_clip_start(found)
        if start is None:
            notes.append({"videoId": video["videoId"], "note": NO_SPEECH_NOTE})
            continue
        clip = folder / f"{video['videoId']}-clip.mp3"
        try:
            seconds = cut_clip(audio, start, clip)
        except Exception as error:
            failed_here = True
            print(f"    {video['videoId']}: cut failed: {str(error)[:200]}", flush=True)
            notes.append({"videoId": video["videoId"], "note": FETCH_FAILED_NOTE})
            continue
        if not seconds:
            notes.append({"videoId": video["videoId"], "note": NO_SPEECH_NOTE})
            continue
        fields = {
            "expectedMediaReviewRevision": str(revision),
            "derivedFromUrl": video["downloadUrl"],
            # The window starts at 0, so this is seconds into the video.
            "startSeconds": str(round(start, 1)),
            "seconds": str(round(seconds, 1)),
            "rank": str(rank),
        }
        transcript = (usable_segment(found) or {}).get("text", "").strip()[:TRANSCRIPT_CHARS]
        if transcript:
            fields["transcript"] = transcript
        body, content_type = multipart(fields, clip.name, clip.read_bytes())
        try:
            call(api, token, "POST", base, body, content_type)
        except ApiError as error:
            if error.status in PREPARATION_STOP_STATUSES:
                raise PreparationStopped() from None
            if error.status not in FINAL_UPLOAD_STATUSES:
                raise  # a deploy or outage: try the slot again next pass
            failed_here = True
            print(f"    {video['videoId']}: refused: {str(error)[:200]}", flush=True)
            notes.append({"videoId": video["videoId"], "note": FETCH_FAILED_NOTE})
            continue
        uploaded += 1

    body = json.dumps({"expectedMediaReviewRevision": revision, "notes": notes}).encode()
    try:
        call(api, token, "POST", f"{base}/done", body, "application/json")
    except ApiError as error:
        if error.status in PREPARATION_STOP_STATUSES:
            raise PreparationStopped() from None
        raise
    return uploaded, failed_here


def prepared_clips_path(item: dict) -> str:
    return f"/admin/content-engine/candidates/{item['candidateId']}/media/{item['slotKey']}/prepared-clips"


def give_up_preparing(api: str, token: str, item: dict) -> None:
    """Best effort: the slot is done, each result noted, so Admin offers the manual pick."""
    notes = [
        {"videoId": str(video.get("videoId"))[:64], "note": PREPARE_FAILED_NOTE}
        for video in (item.get("videos") or [])[:MAX_PREPARED]
    ]
    body = json.dumps({"expectedMediaReviewRevision": item.get("expectedMediaReviewRevision"), "notes": notes}).encode()
    try:
        call(api, token, "POST", f"{prepared_clips_path(item)}/done", body, "application/json")
    except Exception as error:  # the slot is still skipped here; it can be prepared after a restart
        print(f"    could not mark the slot done: {str(error)[:200]}", flush=True)


def pending_voice_preparations(api: str, token: str) -> list:
    """The waiting voice slots; none from an API that has no preparation yet (404)."""
    try:
        return call(api, token, "GET", PENDING_PREPARATIONS_PATH).get("data", [])
    except ApiError as error:
        if error.status == 404:
            return []
        raise


def prepare_pass(
    api: str, token: str, ytdlp_of, whisper_of, skipped: set, quiet: bool, limit: int | None = None
) -> tuple[int, int]:
    """Prepare voice clips for the slots waiting, at most `limit` of them.

    Returns (clips uploaded, items with failures). Watching, and a one-shot
    run, prepare one slot a pass (30–60 s), so a clip the owner chooses
    meanwhile waits for one slot, not for a whole backlog.
    """
    waiting = pending_voice_preparations(api, token)
    waiting = [item for item in waiting if preparation_key(item) not in skipped]
    if limit is not None:
        waiting = waiting[:limit]
    if not waiting:
        if not quiet:
            print("No voice clips to prepare.")
        return 0, 0
    print(f"Preparing {len(waiting)} voice slot(s) on {api}", flush=True)
    prepared = failed = 0
    for item in waiting:
        label = item.get("title") or item.get("candidateId")
        try:
            with tempfile.TemporaryDirectory(prefix="akwaan-voice-") as temp:
                uploaded, failed_here = prepare_item(api, token, item, ytdlp_of, whisper_of, Path(temp))
            prepared += uploaded
            if failed_here:
                failed += 1
                skipped.add(preparation_key(item))
            print(f"  prepared {uploaded} clip(s)  {label}", flush=True)
        except PreparationStopped:
            print(f"  left     {label} (chosen or changed meanwhile)", flush=True)
        except (ApiError, urllib.error.URLError, TimeoutError) as error:  # an outage: listed again next pass
            failed += 1
            print(f"  FAILED   {label}: {str(error)[:200]}", flush=True)
        except Exception as error:  # local (whisper, disk): not tried again until restart or a new revision
            failed += 1
            skipped.add(preparation_key(item))
            print(f"  FAILED   {label}: {str(error)[:200]}", flush=True)
            give_up_preparing(api, token, item)
    return prepared, failed


def install_service(api: str, keychain_service: str, interval: int) -> None:
    """Keep a copy watching in the background (a macOS LaunchAgent)."""
    paths = service_paths(api)
    SERVICE_HOME.mkdir(parents=True, exist_ok=True)
    script = paths["script"]
    shutil.copyfile(Path(__file__).resolve(), script)
    python = newest_python()
    arguments = [python, str(script), "--watch", str(interval), "--api", api, "--keychain-service", keychain_service]
    items = "".join(f"    <string>{value}</string>\n" for value in arguments)
    paths["plist"].parent.mkdir(parents=True, exist_ok=True)
    paths["log"].parent.mkdir(parents=True, exist_ok=True)
    paths["plist"].write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n'
        '<plist version="1.0">\n<dict>\n'
        f"  <key>Label</key><string>{paths['label']}</string>\n"
        f"  <key>ProgramArguments</key>\n  <array>\n{items}  </array>\n"
        "  <key>RunAtLoad</key><true/>\n  <key>KeepAlive</key><true/>\n"
        "  <key>ThrottleInterval</key><integer>30</integer>\n"
        "  <key>EnvironmentVariables</key>\n  <dict>\n"
        "    <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>\n"
        "  </dict>\n"
        f"  <key>StandardOutPath</key><string>{paths['log']}</string>\n"
        f"  <key>StandardErrorPath</key><string>{paths['log']}</string>\n"
        "</dict>\n</plist>\n"
    )
    domain = f"gui/{os.getuid()}"
    subprocess.run(["launchctl", "bootout", f"{domain}/{paths['label']}"], capture_output=True)
    started = subprocess.run(["launchctl", "bootstrap", domain, str(paths["plist"])], capture_output=True, text=True)
    if started.returncode != 0:
        raise SystemExit(f"launchctl could not start the service: {started.stderr.strip()}")
    print(f"Watching {api} every {interval}s as {paths['label']}. Log: {paths['log']}")


def uninstall_service(api: str) -> None:
    """Remove the service for this API only; another API's service keeps running."""
    paths = service_paths(api)
    subprocess.run(["launchctl", "bootout", f"gui/{os.getuid()}/{paths['label']}"], capture_output=True)
    paths["plist"].unlink(missing_ok=True)
    paths["script"].unlink(missing_ok=True)
    print(f"The background fetch service for {api} is removed.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--api", default=DEFAULT_API, help="API origin (default: staging)")
    parser.add_argument("--keychain-service", help="Keychain item with the token (default: the one --link makes)")
    parser.add_argument("--link", action="store_true", help="make this machine's token and print its code for Admin")
    parser.add_argument("--dry-run", action="store_true", help="list what is waiting; fetch nothing")
    parser.add_argument("--watch", type=int, metavar="SECONDS", help="keep running, checking this often")
    parser.add_argument("--install-service", action="store_true", help="watch in the background from now on (macOS)")
    parser.add_argument("--uninstall-service", action="store_true", help="remove the background service")
    parser.add_argument("--speech-segments", nargs="+", metavar="FILE", help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    if args.speech_segments:
        # Run by speech_segments() inside the whisper venv.
        print(json.dumps(transcribe_files(args.speech_segments)))
        return 0
    api = args.api.rstrip("/")
    if args.uninstall_service:
        uninstall_service(api)
        return 0
    keychain_service = args.keychain_service or keychain_service_of(api)
    if args.link:
        link(api, keychain_service)
        return 0
    token = read_token(keychain_service)
    if args.install_service:
        install_service(api, keychain_service, max(10, args.watch or 15))
        return 0

    if args.dry_run:
        waiting = waiting_fetches(api, token)
        print(f"{len(waiting)} clip(s) waiting on {api}")
        for item in waiting:
            print(f"  - {item.get('song') or item.get('title')}  [{item.get('videoId')}]")
        preparing = pending_voice_preparations(api, token)
        print(f"{len(preparing)} voice slot(s) to prepare on {api}")
        for item in preparing:
            videos = ", ".join(video.get("videoId") or "?" for video in (item.get("videos") or [])[:MAX_PREPARED])
            print(f"  - {item.get('title')}  [{videos}]")
        return 0

    state = {"binary": None, "checked": 0.0}

    def ytdlp_of() -> str:
        # Installed or upgraded only when there is something to fetch.
        if state["binary"] is None or time.time() - state["checked"] > UPGRADE_EVERY_SECONDS:
            state["binary"] = ensure_ytdlp()
            state["checked"] = time.time()
        return state["binary"]

    whisper = {"python": None}

    def whisper_of() -> str:
        # Checked (and installed if missing) only when there is speech to find.
        if whisper["python"] is None:
            whisper["python"] = ensure_whisper()
        return whisper["python"]

    skipped: set = set()
    prepared_skipped: set = set()
    if not args.watch:
        done, failed = run_pass(api, token, ytdlp_of, skipped, quiet=False)
        if done or failed:
            print(f"Done: {done} attached, {failed} failed.")
        prepared, unprepared = prepare_pass(
            api, token, ytdlp_of, whisper_of, prepared_skipped, quiet=False, limit=PREPARE_PER_PASS
        )
        if prepared or unprepared:
            print(f"Prepared: {prepared} voice clip(s), {unprepared} slot(s) with failures.")
        return 1 if failed or unprepared else 0

    interval = max(10, args.watch)
    retries: dict = {}
    print(f"Watching {api} every {interval}s", flush=True)
    while True:
        try:
            # Read each pass: a renewed token in the Keychain is picked up.
            token = read_token(keychain_service)
        except (Exception, SystemExit) as error:  # no token yet: try again
            print(f"  pass failed: {str(error)[:200]}", flush=True)
            time.sleep(interval)
            continue
        try:
            run_pass(api, token, ytdlp_of, skipped, quiet=True, retries=retries)
        except (Exception, SystemExit) as error:  # offline, a deploy: try again
            if getattr(error, "status", None) in REFUSED_STATUSES:
                print("  the server refuses this machine: run --link and paste the code in Admin", flush=True)
            print(f"  pass failed: {str(error)[:200]}", flush=True)
        try:
            # After the chosen clips, which the owner is waiting for.
            prepare_pass(api, token, ytdlp_of, whisper_of, prepared_skipped, quiet=True, limit=PREPARE_PER_PASS)
        except (Exception, SystemExit) as error:  # never stops the loop or the chosen-clip fetches
            print(f"  preparation failed: {str(error)[:200]}", flush=True)
        time.sleep(interval)


if __name__ == "__main__":
    sys.exit(main())
