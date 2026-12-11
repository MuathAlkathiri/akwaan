#!/usr/bin/env python3
"""Bring the YouTube clips a reviewer chose in Admin, and send them up.

The API host is refused YouTube's media, so the Content Engine only searches
there. A reviewer picks a result on the candidate; this tool, run on the
owner's machine, reads the waiting list, fetches each recording's sound with
yt-dlp and uploads it to the candidate's slot. The server cuts the clip.

    python3 ai/scripts/fetch_youtube_audio.py            # staging
    python3 ai/scripts/fetch_youtube_audio.py --dry-run  # list only
    python3 ai/scripts/fetch_youtube_audio.py --api https://<host> --keychain-service <name>
    python3 ai/scripts/fetch_youtube_audio.py --install-service    # watch in the background
    python3 ai/scripts/fetch_youtube_audio.py --uninstall-service
    # production, beside staging's service (its own label, log and token):
    python3 ai/scripts/fetch_youtube_audio.py --api https://akwaan-api.onrender.com \
        --keychain-service akwaan-prod-admin-token --install-service

Each API gets its own background service: staging keeps the original label
and log, any other API's label and log carry its host, so installing or
removing one never touches another.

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
import time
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
#: A later start than the whole opening can reach is fetched as a window that
#: begins this long before it: one clip, so a start near the video's end still
#: leaves room to cut a whole one.
LATE_LEAD_SECONDS = 15
#: Refusals of an upload that sending the same file again cannot change.
FINAL_UPLOAD_STATUSES = (413, 422)
#: The upload route takes 5 MB.
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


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


def fetch_audio(ytdlp: str, video_id: str, start_seconds: int | None, folder: Path) -> tuple[Path, int]:
    """(the file, the second of the video it begins at)."""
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


def report_failure(api: str, token: str, item: dict, error: Exception) -> None:
    """Take the slot out of waiting, so Admin says why and offers a new choice."""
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
    except Exception as unreported:
        # 409: the slot already stopped waiting, or another clip was chosen.
        if getattr(unreported, "status", None) != 409:
            print(f"  could not tell the server: {str(unreported)[:200]}", flush=True)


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
    host = re.sub(r"^https?://", "", api.rstrip("/")).split("/")[0]
    suffix = "" if api.rstrip("/") == DEFAULT_API else "." + re.sub(r"[^a-z0-9]+", "-", host.lower()).strip("-")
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
    """What was tried: choosing again, or another start, is a new attempt."""
    return (item.get("candidateId"), item.get("slotKey"), item.get("downloadUrl"), item.get("startSeconds"))


def run_pass(api: str, token: str, ytdlp_of, skipped: set, quiet: bool) -> tuple[int, int]:
    """Fetch and upload everything waiting once. Returns (attached, failed)."""
    waiting = call(api, token, "GET", "/admin/content-engine/pending-media-fetches").get("data", [])
    waiting = [item for item in waiting if attempt_key(item) not in skipped]
    if not waiting:
        if not quiet:
            print("Nothing is waiting.")
        return 0, 0
    print(f"{len(waiting)} clip(s) waiting on {api}", flush=True)
    done = failed = 0
    with tempfile.TemporaryDirectory(prefix="akwaan-yt-") as temp:
        for item in waiting:
            label = item.get("song") or item.get("title") or item.get("candidateId")
            video_id = item.get("videoId")
            uploading = False
            try:
                if not is_video_id(video_id):
                    raise RuntimeError("not a YouTube video id")
                audio, section_start = fetch_audio(ytdlp_of(), video_id, item.get("startSeconds"), Path(temp))
                fields = {
                    "expectedMediaReviewRevision": str(item["expectedMediaReviewRevision"]),
                    "derivedFromUrl": item["downloadUrl"],
                }
                if section_start:
                    fields["sectionStartSeconds"] = str(section_start)
                body, content_type = multipart(
                    fields,
                    audio.name,
                    audio.read_bytes(),
                )
                uploading = True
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
                print(f"  ok      {label}", flush=True)
            except Exception as error:  # one bad clip never stops the rest
                failed += 1
                # Not sent again as it is: the same recording fails the same way.
                skipped.add(attempt_key(item))
                print(f"  FAILED  {label}: {error}", flush=True)
                # An upload lost to a deploy or the network is not the clip's fault.
                if not uploading or getattr(error, "status", None) in FINAL_UPLOAD_STATUSES:
                    report_failure(api, token, item, error)
    return done, failed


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
    parser.add_argument("--keychain-service", default=DEFAULT_KEYCHAIN_SERVICE)
    parser.add_argument("--dry-run", action="store_true", help="list what is waiting; fetch nothing")
    parser.add_argument("--watch", type=int, metavar="SECONDS", help="keep running, checking this often")
    parser.add_argument("--install-service", action="store_true", help="watch in the background from now on (macOS)")
    parser.add_argument("--uninstall-service", action="store_true", help="remove the background service")
    args = parser.parse_args(argv)
    api = args.api.rstrip("/")
    if args.uninstall_service:
        uninstall_service(api)
        return 0
    token = read_token(args.keychain_service)
    if args.install_service:
        install_service(api, args.keychain_service, max(10, args.watch or 15))
        return 0

    if args.dry_run:
        waiting = call(api, token, "GET", "/admin/content-engine/pending-media-fetches").get("data", [])
        print(f"{len(waiting)} clip(s) waiting on {api}")
        for item in waiting:
            print(f"  - {item.get('song') or item.get('title')}  [{item.get('videoId')}]")
        return 0

    state = {"binary": None, "checked": 0.0}

    def ytdlp_of() -> str:
        # Installed or upgraded only when there is something to fetch.
        if state["binary"] is None or time.time() - state["checked"] > UPGRADE_EVERY_SECONDS:
            state["binary"] = ensure_ytdlp()
            state["checked"] = time.time()
        return state["binary"]

    skipped: set = set()
    if not args.watch:
        done, failed = run_pass(api, token, ytdlp_of, skipped, quiet=False)
        if done or failed:
            print(f"Done: {done} attached, {failed} failed.")
        return 1 if failed else 0

    interval = max(10, args.watch)
    print(f"Watching {api} every {interval}s", flush=True)
    while True:
        try:
            # Read each pass: a renewed token in the Keychain is picked up.
            run_pass(api, read_token(args.keychain_service), ytdlp_of, skipped, quiet=True)
        except (Exception, SystemExit) as error:  # offline, a deploy, no token: try again
            print(f"  pass failed: {str(error)[:200]}", flush=True)
        time.sleep(interval)


if __name__ == "__main__":
    sys.exit(main())
