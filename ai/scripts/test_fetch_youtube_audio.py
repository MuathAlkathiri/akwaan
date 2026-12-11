import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import fetch_youtube_audio as tool
from fetch_youtube_audio import attempt_key, is_video_id, multipart, plan_section

ITEM = {
    "candidateId": "c",
    "slotKey": "song-audio",
    "videoId": "dQw4w9WgXcQ",
    "downloadUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "song": "الأطلال",
    "startSeconds": 609,
    "expectedMediaReviewRevision": 4,
}


class FakeApi:
    def __init__(self, upload_error=None, report_error=None):
        self.posts = []
        self.upload_error = upload_error
        self.report_error = report_error

    def __call__(self, api, token, method, path, body=None, content_type=None):
        if method == "GET":
            return {"data": [dict(self.item)]}
        self.posts.append((path, body, content_type))
        if path.endswith("/asset") and self.upload_error:
            raise self.upload_error
        if path.endswith("/fetch-failure") and self.report_error:
            raise self.report_error
        return {}

    item = ITEM


def run(api, fetch):
    with mock.patch.object(tool, "call", api), mock.patch.object(tool, "fetch_audio", fetch):
        with contextlib.redirect_stdout(io.StringIO()):
            return tool.run_pass("https://api", "t", lambda: "yt-dlp", set(), quiet=True)


def fetched(ytdlp, video_id, start_seconds, folder):
    audio = Path(folder) / "a.mp3"
    audio.write_bytes(b"ID3")
    return audio, plan_section(start_seconds)[0]


def broken(error):
    def fetch(*_):
        raise error

    return fetch


class FetchYoutubeAudioTest(unittest.TestCase):
    def test_video_id_is_eleven_safe_characters(self):
        self.assertTrue(is_video_id("dQw4w9WgXcQ"))
        self.assertFalse(is_video_id("dQw4w9WgXcQ; rm -rf ~"))
        self.assertFalse(is_video_id("--exec"))
        self.assertFalse(is_video_id(None))

    def test_default_section_is_the_opening(self):
        self.assertEqual(plan_section(None), (0, 150, 96))
        self.assertEqual(plan_section(20), (0, 150, 96))

    def test_a_later_start_fetches_further_at_a_lower_bitrate(self):
        self.assertEqual(plan_section(200), (0, 260, 96))
        self.assertEqual(plan_section(400), (0, 460, 64))
        self.assertEqual(plan_section(540), (0, 600, 64))

    def test_a_late_start_fetches_only_a_window_around_it(self):
        self.assertEqual(plan_section(541), (526, 601, 96))
        self.assertEqual(plan_section(609), (594, 669, 96))
        self.assertEqual(plan_section(2010), (1995, 2070, 96))

    def test_fetching_a_late_window_asks_yt_dlp_for_it_and_returns_its_offset(self):
        commands = []

        def fake_run(command, **_):
            commands.append(command)
            Path(command[command.index("-o") + 1].replace("%(ext)s", "mp3")).write_bytes(b"ID3")
            return mock.Mock(returncode=0, stdout="2400\n", stderr="")

        with mock.patch.object(tool.subprocess, "run", fake_run):
            with tool.tempfile.TemporaryDirectory() as temp:
                audio, offset = tool.fetch_audio("yt-dlp", "dQw4w9WgXcQ", 2010, Path(temp))
        self.assertEqual(offset, 1995)
        self.assertEqual(commands[0][commands[0].index("--download-sections") + 1], "*1995-2070")
        self.assertTrue(audio.name.endswith(".mp3"))

    def test_a_start_past_the_end_of_the_video_has_its_own_reason(self):
        def fake_run(command, **_):
            return mock.Mock(returncode=1, stdout="600\n", stderr="ERROR: ffmpeg exited with code 1")

        with mock.patch.object(tool.subprocess, "run", fake_run):
            with tool.tempfile.TemporaryDirectory() as temp:
                with self.assertRaises(tool.FetchFailure) as raised:
                    tool.fetch_audio("yt-dlp", "dQw4w9WgXcQ", 609, Path(temp))
        self.assertEqual(raised.exception.reason, "START_BEYOND_RECORDING")

    def test_a_late_window_is_uploaded_with_its_offset(self):
        api = FakeApi()
        self.assertEqual(run(api, fetched), (1, 0))
        [(path, body, _)] = api.posts
        self.assertTrue(path.endswith("/media/song-audio/asset"))
        self.assertIn(b'name="sectionStartSeconds"\r\n\r\n594\r\n', body)

    def test_an_early_start_is_uploaded_as_before(self):
        api = FakeApi()
        api.item = dict(ITEM, startSeconds=42)
        run(api, fetched)
        self.assertNotIn(b"sectionStartSeconds", api.posts[0][1])

    def test_a_fetch_failure_is_reported_to_the_slot(self):
        api = FakeApi()
        self.assertEqual(run(api, broken(RuntimeError("yt-dlp: Video unavailable" + "x" * 400))), (0, 1))
        [(path, body, content_type)] = api.posts
        self.assertEqual(path, "/admin/content-engine/candidates/c/media/song-audio/fetch-failure")
        self.assertEqual(content_type, "application/json")
        report = json.loads(body)
        self.assertEqual(report["reason"], "LOCAL_FETCH_FAILED")
        self.assertEqual(report["downloadUrl"], ITEM["downloadUrl"])
        self.assertEqual(report["expectedMediaReviewRevision"], 4)
        self.assertTrue(report["detail"].startswith("yt-dlp: Video unavailable"))
        self.assertEqual(len(report["detail"]), 300)

    def test_a_refused_upload_is_reported_and_a_server_outage_is_not(self):
        refused = FakeApi(upload_error=tool.ApiError(422, "AUDIO_CUT_FAILED"))
        run(refused, fetched)
        self.assertTrue(refused.posts[-1][0].endswith("/fetch-failure"))
        for status in (409, 500, 502, 503):
            outage = FakeApi(upload_error=tool.ApiError(status, "no"))
            run(outage, fetched)
            self.assertEqual(len(outage.posts), 1, status)

    def test_a_report_that_fails_does_not_stop_the_pass(self):
        api = FakeApi(report_error=tool.ApiError(404, "old server"))
        self.assertEqual(run(api, broken(RuntimeError("yt-dlp: no"))), (0, 1))

    def test_multipart_carries_fields_and_file(self):
        body, content_type = multipart(
            {"expectedMediaReviewRevision": "3", "derivedFromUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"},
            "dQw4w9WgXcQ.mp3",
            b"ID3bytes",
        )
        boundary = content_type.split("boundary=")[1]
        self.assertTrue(body.endswith(f"--{boundary}--\r\n".encode()))
        self.assertIn(b'name="expectedMediaReviewRevision"\r\n\r\n3\r\n', body)
        self.assertIn(b'name="asset"; filename="dQw4w9WgXcQ.mp3"', body)
        self.assertIn(b"ID3bytes", body)

    def test_choosing_again_or_another_start_is_a_new_attempt(self):
        item = {"candidateId": "c", "slotKey": "song-audio", "downloadUrl": "u", "startSeconds": None}
        self.assertEqual(attempt_key(item), attempt_key(dict(item, expectedMediaReviewRevision=9)))
        self.assertNotEqual(attempt_key(item), attempt_key(dict(item, startSeconds=95)))
        self.assertNotEqual(attempt_key(item), attempt_key(dict(item, downloadUrl="v")))



class ServicePathsTest(unittest.TestCase):
    """Each API has its own background service, so production runs beside staging."""

    def test_staging_keeps_the_names_it_was_installed_under(self):
        paths = tool.service_paths(tool.DEFAULT_API + "/")
        self.assertEqual(paths["label"], "com.akwaan.youtube-fetch")
        self.assertEqual(paths["plist"].name, "com.akwaan.youtube-fetch.plist")
        self.assertEqual(paths["log"].name, "akwaan-youtube-fetch.log")
        self.assertEqual(paths["script"].name, "fetch_youtube_audio.py")

    def test_another_api_gets_its_own_label_log_and_script(self):
        staging = tool.service_paths(tool.DEFAULT_API)
        production = tool.service_paths("https://akwaan-api.onrender.com")
        self.assertEqual(production["label"], "com.akwaan.youtube-fetch.akwaan-api-onrender-com")
        self.assertEqual(production["log"].name, "akwaan-youtube-fetch-akwaan-api-onrender-com.log")
        for key in ("label", "plist", "log", "script"):
            self.assertNotEqual(production[key], staging[key])

    def test_installing_and_removing_production_never_touches_staging(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            calls = []

            def fake_run(command, **kwargs):
                calls.append(command)
                return mock.Mock(returncode=0, stderr="")

            staging = tool.service_paths(tool.DEFAULT_API)
            with mock.patch.object(tool, "SERVICE_HOME", root / "home"), \
                    mock.patch.object(tool, "LAUNCH_AGENTS", root / "agents"), \
                    mock.patch.object(tool, "LOGS", root / "logs"), \
                    mock.patch.object(tool, "newest_python", return_value="/usr/bin/python3"), \
                    mock.patch.object(tool.subprocess, "run", side_effect=fake_run), \
                    contextlib.redirect_stdout(io.StringIO()):
                staging = tool.service_paths(tool.DEFAULT_API)
                staging["plist"].parent.mkdir(parents=True)
                staging["plist"].write_text("staging")
                tool.install_service("https://akwaan-api.onrender.com", "akwaan-prod-admin-token", 15)
                production = tool.service_paths("https://akwaan-api.onrender.com")
                plist = production["plist"].read_text()
                self.assertIn("com.akwaan.youtube-fetch.akwaan-api-onrender-com", plist)
                self.assertIn("akwaan-prod-admin-token", plist)
                self.assertIn(str(production["log"]), plist)
                tool.uninstall_service("https://akwaan-api.onrender.com")
                self.assertFalse(production["plist"].exists())
                self.assertEqual(staging["plist"].read_text(), "staging")
            touched = [part for command in calls for part in command if "youtube-fetch" in part]
            self.assertTrue(touched)
            self.assertTrue(all(part.endswith(("akwaan-api-onrender-com", ".plist")) for part in touched))


if __name__ == "__main__":
    unittest.main()
