#!/usr/bin/env python3
"""Bring the YouTube clips a reviewer chose in Admin, and send them up.

The API host is refused YouTube's media, so the Content Engine only searches
there. A reviewer picks a result on the candidate; this tool, run on the
owner's machine, reads the waiting list, fetches each recording's sound with
yt-dlp and uploads it to the candidate's slot. The server cuts the clip.

    python3 ai/scripts/fetch_youtube_audio.py            # staging
    python3 ai/scripts/fetch_youtube_audio.py --dry-run  # list only
    python3 ai/scripts/fetch_youtube_audio.py --api https://<host> --keychain-service <name>

The admin token is read from the environment (AKWAAN_ADMIN_TOKEN) or the
macOS Keychain (account `akwaan`) and is never printed. yt-dlp lives in its
own virtualenv under ~/.cache/akwaan and is upgraded on every run, because an
old yt-dlp stops working against YouTube within weeks. Needs ffmpeg and node.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import uuid
from pathlib import Path

DEFAULT_API = "https://akwaan-api-staging.onrender.com"
DEFAULT_KEYCHAIN_SERVICE = "akwaan-staging-admin-token"
KEYCHAIN_ACCOUNT = "akwaan"
VENV = Path.home() / ".cache" / "akwaan" / "yt-dlp-venv"
VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
#: With no start from the reviewer the server listens for the voice in this much.
DEFAULT_SECONDS = 150
#: A clip plus room around the reviewer's start.
AFTER_START_SECONDS = 60
MAX_END_SECONDS = 600
#: The upload route takes 5 MB.
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def is_video_id(value: object) -> bool:
    return isinstance(value, str) and bool(VIDEO_ID.match(value))


def plan_section(start_seconds: int | None) -> tuple[int, int]:
    """(end second, kbps) of the part to fetch, always from the start.

    The server reads the reviewer's start against the file it receives, so
    the file begins at zero. A late start means a longer file at a lower
    bitrate, to stay inside the upload limit.
    """
    end = DEFAULT_SECONDS
    if start_seconds is not None:
        end = max(DEFAULT_SECONDS, start_seconds + AFTER_START_SECONDS)
    if end > MAX_END_SECONDS:
        raise ValueError(
            f"start {start_seconds}s is beyond the first {MAX_END_SECONDS - AFTER_START_SECONDS}s"
        )
    return end, (96 if end <= 380 else 64)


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
            f"No admin token: set AKWAAN_ADMIN_TOKEN or add Keychain item '{service}' (account {KEYCHAIN_ACCOUNT})."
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
        raise RuntimeError(f"{method} {path} -> {error.code}: {detail}") from None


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


def fetch_audio(ytdlp: str, video_id: str, start_seconds: int | None, folder: Path) -> Path:
    end, kbps = plan_section(start_seconds)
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
            f"*0-{end}",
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
    if result.returncode != 0 or not target.exists():
        last = (result.stderr.strip().splitlines() or ["no output"])[-1]
        raise RuntimeError(f"yt-dlp: {last[:300]}")
    if target.stat().st_size > MAX_UPLOAD_BYTES:
        raise RuntimeError(f"file is {target.stat().st_size} bytes, over the 5 MB upload limit")
    return target


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--api", default=DEFAULT_API, help="API origin (default: staging)")
    parser.add_argument("--keychain-service", default=DEFAULT_KEYCHAIN_SERVICE)
    parser.add_argument("--dry-run", action="store_true", help="list what is waiting; fetch nothing")
    args = parser.parse_args(argv)
    api = args.api.rstrip("/")
    token = read_token(args.keychain_service)

    waiting = call(api, token, "GET", "/admin/content-engine/pending-media-fetches").get("data", [])
    if not waiting:
        print("Nothing is waiting.")
        return 0
    print(f"{len(waiting)} clip(s) waiting on {api}")
    if args.dry_run:
        for item in waiting:
            print(f"  - {item.get('song') or item.get('title')}  [{item.get('videoId')}]")
        return 0

    ytdlp = ensure_ytdlp()
    done = failed = 0
    with tempfile.TemporaryDirectory(prefix="akwaan-yt-") as temp:
        for item in waiting:
            label = item.get("song") or item.get("title") or item.get("candidateId")
            video_id = item.get("videoId")
            try:
                if not is_video_id(video_id):
                    raise RuntimeError("not a YouTube video id")
                audio = fetch_audio(ytdlp, video_id, item.get("startSeconds"), Path(temp))
                body, content_type = multipart(
                    {
                        "expectedMediaReviewRevision": str(item["expectedMediaReviewRevision"]),
                        "derivedFromUrl": item["downloadUrl"],
                    },
                    audio.name,
                    audio.read_bytes(),
                )
                call(
                    api,
                    token,
                    "POST",
                    f"/admin/content-engine/candidates/{item['candidateId']}/media/{item['slotKey']}/asset",
                    body,
                    content_type,
                )
                audio.unlink(missing_ok=True)
                done += 1
                print(f"  ok      {label}")
            except Exception as error:  # one bad clip never stops the rest
                failed += 1
                print(f"  FAILED  {label}: {error}")
    print(f"Done: {done} attached, {failed} failed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
