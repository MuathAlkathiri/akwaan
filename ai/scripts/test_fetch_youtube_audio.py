import contextlib
import hashlib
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
        for status in (500, 502, 503):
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
        self.assertNotEqual(attempt_key(item), attempt_key(dict(item, durationSeconds=16.2)))


class ChangingApi:
    """A server whose list moves on: each GET answers the next of `lists`."""

    def __init__(self, lists, answers):
        self.lists = list(lists)
        self.answers = list(answers)
        self.posts = []

    def __call__(self, api, token, method, path, body=None, content_type=None):
        if method == "GET":
            return {"data": self.lists.pop(0) if len(self.lists) > 1 else self.lists[0]}
        self.posts.append((path, body))
        answer = self.answers.pop(0) if self.answers else {}
        if isinstance(answer, Exception):
            raise answer
        return answer


def one_pass(api, fetch=fetched, skipped=None, retries=None):
    out = io.StringIO()
    with mock.patch.object(tool, "call", api), mock.patch.object(tool, "fetch_audio", fetch):
        with contextlib.redirect_stdout(out):
            result = tool.run_pass(
                "https://api", "t", lambda: "yt-dlp", skipped if skipped is not None else set(), True, retries
            )
    return result, out.getvalue()


CONFLICT = tool.ApiError(409, "MEDIA_REVISION_CONFLICT")


class RefusedUploadTest(unittest.TestCase):
    def test_a_moved_revision_is_read_again_and_the_same_file_sent(self):
        fetches = []

        def fetch(*args):
            fetches.append(args)
            return fetched(*args)

        api = ChangingApi([[ITEM], [dict(ITEM, expectedMediaReviewRevision=5)]], [CONFLICT, {}])
        result, _ = one_pass(api, fetch)
        self.assertEqual(result, (1, 0))
        self.assertEqual(len(fetches), 1)
        self.assertEqual([fields_of(body)["expectedMediaReviewRevision"] for _, body in api.posts], ["4", "5"])

    def test_a_question_that_no_longer_waits_is_left_with_a_word(self):
        skipped = set()
        api = ChangingApi([[ITEM], []], [CONFLICT])
        result, printed = one_pass(api, skipped=skipped)
        self.assertEqual(result, (0, 0))
        self.assertEqual(len(api.posts), 1)
        self.assertIn("left", printed)
        self.assertEqual(skipped, set())

    def test_another_choice_made_meanwhile_is_not_given_the_old_clip(self):
        for change in ({"startSeconds": 700}, {"downloadUrl": "v"}, {"durationSeconds": 12}):
            api = ChangingApi([[ITEM], [dict(ITEM, expectedMediaReviewRevision=5, **change)]], [CONFLICT, {}])
            one_pass(api)
            self.assertEqual(len(api.posts), 1, change)

    def test_endless_conflicts_come_back_next_pass_instead_of_vanishing(self):
        skipped, retries = set(), {}
        api = ChangingApi([[ITEM]], [CONFLICT] * 9)
        with mock.patch.object(tool.time, "time", return_value=1000.0):
            result, _ = one_pass(api, skipped=skipped, retries=retries)
        self.assertEqual(result, (0, 1))
        self.assertEqual(len(api.posts), tool.CONFLICT_TRIES)
        self.assertEqual(skipped, set())
        self.assertIn(attempt_key(ITEM), retries)

    def test_an_outage_is_tried_later_and_told_to_the_slot_in_the_end(self):
        skipped, retries, clock = set(), {}, [1000.0]
        outage = tool.ApiError(503, "deploying")
        api = ChangingApi([[ITEM]], [outage] * (tool.MAX_TRIES) + [{}])
        with mock.patch.object(tool.time, "time", side_effect=lambda: clock[0]):
            one_pass(api, skipped=skipped, retries=retries)
            one_pass(api, skipped=skipped, retries=retries)
            self.assertEqual(len(api.posts), 1, "not again at once")
            for _ in range(tool.MAX_TRIES - 1):
                clock[0] += 24 * 3600
                one_pass(api, skipped=skipped, retries=retries)
        self.assertTrue(api.posts[-1][0].endswith("/fetch-failure"))
        self.assertEqual(len(api.posts), tool.MAX_TRIES + 1)
        self.assertIn(attempt_key(ITEM), skipped)

    def test_a_failure_nobody_heard_about_is_not_forgotten(self):
        skipped, retries = set(), {}
        api = ChangingApi([[ITEM]], [tool.ApiError(503, "deploying")])
        with mock.patch.object(tool.time, "time", return_value=1000.0):
            one_pass(api, broken(RuntimeError("yt-dlp: no")), skipped, retries)
        self.assertEqual(skipped, set())
        self.assertIn(attempt_key(ITEM), retries)

    def test_a_refused_token_stops_the_pass_and_blames_no_clip(self):
        api = ChangingApi([[ITEM]], [tool.ApiError(401, "Unauthorized")])
        skipped = set()
        with self.assertRaises(tool.ApiError):
            one_pass(api, skipped=skipped)
        self.assertEqual(skipped, set())
        self.assertEqual(len(api.posts), 1)


EXACT = dict(ITEM, startSeconds=41.5, durationSeconds=16.2)


class ExactWindowTest(unittest.TestCase):
    def test_an_exact_clip_is_cut_here_and_sent_small_with_room_around_it(self):
        cuts = []

        def cut(source, first, seconds, target):
            cuts.append((source.name, first, seconds))
            target.write_bytes(b"ID3small")
            return seconds

        api = ChangingApi([[EXACT]], [{}])
        with mock.patch.object(tool, "whole_recording", lambda ytdlp, video_id: Path(f"/cache/{video_id}.m4a")), \
                mock.patch.object(tool, "cut_window", cut):
            result, _ = one_pass(api, broken(AssertionError("the whole recording is enough")))
        self.assertEqual(result, (1, 0))
        self.assertEqual(cuts, [("dQw4w9WgXcQ.m4a", 40, 19)])
        self.assertEqual(fields_of(api.posts[0][1])["sectionStartSeconds"], "40")
        self.assertIn(b"ID3small", api.posts[0][1])

    def test_a_clip_at_the_very_start_begins_at_zero(self):
        self.assertEqual(tool.plan_window(0.4, 15), (0, 17))

    def test_a_start_past_the_end_has_its_own_reason(self):
        api = ChangingApi([[EXACT]], [{}])
        with mock.patch.object(tool, "whole_recording", lambda *_: Path("/cache/x.m4a")), \
                mock.patch.object(tool, "cut_window", lambda *_: 0.0):
            one_pass(api)
        self.assertEqual(json.loads(api.posts[0][1])["reason"], "START_BEYOND_RECORDING")

    def test_a_recording_is_downloaded_once_and_old_ones_go(self):
        runs = []

        def fake_run(command, **_):
            runs.append(command)
            Path(command[command.index("-o") + 1].replace("%(ext)s", "m4a")).write_bytes(b"sound")
            return mock.Mock(returncode=0, stdout="", stderr="")

        with tempfile.TemporaryDirectory() as temp, \
                mock.patch.object(tool, "RECORDINGS", Path(temp)), \
                mock.patch.object(tool.subprocess, "run", fake_run):
            first = tool.whole_recording("yt-dlp", "dQw4w9WgXcQ")
            self.assertEqual(tool.whole_recording("yt-dlp", "dQw4w9WgXcQ"), first)
            self.assertEqual(len(runs), 1)
            self.assertNotIn("--download-sections", runs[0])
            for index in range(tool.KEPT_RECORDINGS + 2):
                tool.whole_recording("yt-dlp", f"aaaaaaaaaa{index:x}")
            self.assertEqual(len(list(Path(temp).iterdir())), tool.KEPT_RECORDINGS)

    def test_a_failed_download_leaves_nothing_behind(self):
        def fake_run(command, **_):
            Path(command[command.index("-o") + 1].replace("%(ext)s", "m4a.part")).write_bytes(b"half")
            return mock.Mock(returncode=1, stdout="", stderr="ERROR: Video unavailable")

        with tempfile.TemporaryDirectory() as temp, \
                mock.patch.object(tool, "RECORDINGS", Path(temp)), \
                mock.patch.object(tool.subprocess, "run", fake_run):
            with self.assertRaisesRegex(RuntimeError, "Video unavailable"):
                tool.whole_recording("yt-dlp", "dQw4w9WgXcQ")
            self.assertEqual(list(Path(temp).iterdir()), [])


class LinkTest(unittest.TestCase):
    def link(self, stored=True):
        calls = []

        def fake_run(command, **kwargs):
            calls.append((command, kwargs.get("input")))
            if "find-generic-password" in command:
                token = calls[0][1].split(" -w ")[1].split()[0] if stored else ""
                return mock.Mock(returncode=0 if stored else 44, stdout=token + "\n", stderr="")
            return mock.Mock(returncode=0, stdout="", stderr="")

        out = io.StringIO()
        with mock.patch.object(tool.subprocess, "run", fake_run), contextlib.redirect_stdout(out):
            tool.link("https://api", "akwaan-test-fetch-token")
        return calls, out.getvalue()

    def test_only_the_code_is_printed_and_the_token_is_never_on_a_command_line(self):
        calls, printed = self.link()
        command, typed = calls[0]
        token = typed.split(" -w ")[1].split()[0]
        self.assertRegex(token, r"^akf_[A-Za-z0-9_-]{43}$")
        self.assertEqual(command, ["security", "-i"])
        self.assertNotIn(token, " ".join(" ".join(one) for one, _ in calls))
        self.assertNotIn(token, printed)
        self.assertIn(hashlib.sha256(token.encode()).hexdigest(), printed)

    def test_a_token_that_was_not_stored_gives_no_code(self):
        with self.assertRaises(SystemExit):
            self.link(stored=False)

    def test_each_api_has_its_own_token(self):
        self.assertEqual(tool.keychain_service_of(tool.DEFAULT_API), "akwaan-staging-fetch-token")
        self.assertEqual(
            tool.keychain_service_of("https://akwaan-api.onrender.com"),
            "akwaan-akwaan-api-onrender-com-fetch-token",
        )


FIRST = "aaaaaaaaaaa"
SECOND = "bbbbbbbbbbb"
VOICE_ITEM = {
    "candidateId": "c",
    "jobId": "j",
    "slotKey": "voice-audio",
    "title": "Kratos",
    "expectedMediaReviewRevision": 7,
    "videos": [
        {"videoId": FIRST, "downloadUrl": f"https://www.youtube.com/watch?v={FIRST}", "title": "one", "seconds": 300},
        {"videoId": SECOND, "downloadUrl": f"https://www.youtube.com/watch?v={SECOND}", "title": "two", "seconds": 90},
    ],
}
PREP_BASE = "/admin/content-engine/candidates/c/media/voice-audio/prepared-clips"


class PrepareApi:
    def __init__(self, item=None, errors=None, items=None):
        self.item = item or VOICE_ITEM
        self.items = items
        self.errors = errors or {}
        self.gets = []
        self.posts = []

    def __call__(self, api, token, method, path, body=None, content_type=None):
        if method == "GET":
            self.gets.append(path)
            error = self.errors.get(path)
            if error:
                raise error
            return {"data": json.loads(json.dumps(self.items or [self.item]))}
        self.posts.append((path, body, content_type))
        error = self.errors.get(path)
        if error:
            raise error
        return {}


def fields_of(body: bytes) -> dict:
    found = {}
    for part in body.split(b"--")[1:]:
        head, _, value = part.partition(b"\r\n\r\n")
        if b'name="' in head and b"filename=" not in head:
            name = head.split(b'name="')[1].split(b'"')[0].decode()
            found[name] = value[: -len(b"\r\n")].decode()
    return found


def prepare(api, segments, cut_seconds=8.0, fetch=None, skipped=None, limit=None, whisper_of=None, speech=None):
    fetches = []

    def fake_fetch(ytdlp, video_id, start_seconds, folder, end_seconds=None):
        fetches.append((video_id, start_seconds, end_seconds))
        audio = Path(folder) / f"{video_id}.mp3"
        audio.write_bytes(b"ID3")
        return audio, 0

    def fake_segments(python, paths):
        return {str(path): segments.get(Path(path).stem, []) for path in paths}

    def fake_cut(source, start, target):
        Path(target).write_bytes(b"ID3clip")
        return cut_seconds

    with mock.patch.object(tool, "call", api), \
            mock.patch.object(tool, "fetch_audio", fetch or fake_fetch), \
            mock.patch.object(tool, "speech_segments", speech or fake_segments), \
            mock.patch.object(tool, "cut_clip", fake_cut), \
            contextlib.redirect_stdout(io.StringIO()):
        result = tool.prepare_pass(
            "https://api", "t", lambda: "yt-dlp", whisper_of or (lambda: "python"),
            skipped if skipped is not None else set(), quiet=True,
            **({"limit": limit} if limit is not None else {}),
        )
    return result, fetches


class PrepareVoiceClipsTest(unittest.TestCase):
    def test_constants(self):
        self.assertEqual(tool.PREPARE_SECONDS, 180)
        self.assertEqual(tool.CLIP_SECONDS, 8)
        self.assertEqual(tool.LEAD_SECONDS, 0.3)
        self.assertEqual(tool.MIN_SPEECH_SECONDS, 2.0)
        self.assertEqual(tool.MIN_CLIP_SECONDS, 3.0)
        self.assertEqual(tool.MAX_PREPARED, 3)
        self.assertEqual(tool.NO_SPEECH_NOTE, "ما لقيت كلام")

    def test_clip_starts_just_before_the_first_long_spoken_segment(self):
        segments = [{"start": 1, "end": 2, "text": "hi"}, {"start": 5, "end": 9, "text": "Boy!"}]
        self.assertAlmostEqual(tool.choose_clip_start(segments), 4.7)

    def test_a_segment_without_words_is_not_speech(self):
        self.assertIsNone(tool.choose_clip_start([{"start": 0.1, "end": 3, "text": "..."}]))
        self.assertIsNone(tool.choose_clip_start([]))

    def test_the_start_never_goes_below_zero(self):
        self.assertEqual(tool.choose_clip_start([{"start": 0.1, "end": 3, "text": "Boy"}]), 0.0)

    def test_arabic_words_count_as_speech(self):
        self.assertEqual(tool.choose_clip_start([{"start": 10, "end": 13, "text": "يا ولد"}]), 9.7)

    def test_fetching_a_preparation_window_asks_for_the_opening_at_96k(self):
        commands = []

        def fake_run(command, **_):
            commands.append(command)
            Path(command[command.index("-o") + 1].replace("%(ext)s", "mp3")).write_bytes(b"ID3")
            return mock.Mock(returncode=0, stdout="300\n", stderr="")

        with mock.patch.object(tool.subprocess, "run", fake_run):
            with tempfile.TemporaryDirectory() as temp:
                audio, offset = tool.fetch_audio("yt-dlp", FIRST, None, Path(temp), end_seconds=180)
        command = commands[0]
        self.assertEqual(command[command.index("--download-sections") + 1], "*0-180")
        self.assertEqual(command[command.index("--audio-quality") + 1], "96K")
        self.assertEqual(offset, 0)
        self.assertEqual(audio.name, f"{FIRST}.mp3")

    def test_one_clip_uploaded_and_the_silent_result_noted(self):
        api = PrepareApi()
        segments = {FIRST: [{"start": 1, "end": 2, "text": "hi"}, {"start": 5, "end": 9, "text": " Boy! " + "x" * 200}]}
        (prepared, failed), fetches = prepare(api, segments)
        self.assertEqual((prepared, failed), (1, 0))
        self.assertEqual(api.gets, ["/admin/content-engine/pending-voice-preparations"])
        self.assertEqual(fetches, [(FIRST, None, 180), (SECOND, None, 180)])
        self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE, PREP_BASE + "/done"])
        upload = fields_of(api.posts[0][1])
        self.assertEqual(upload["rank"], "0")
        self.assertEqual(upload["startSeconds"], "4.7")
        self.assertEqual(upload["seconds"], "8.0")
        self.assertEqual(upload["derivedFromUrl"], VOICE_ITEM["videos"][0]["downloadUrl"])
        self.assertEqual(upload["expectedMediaReviewRevision"], "7")
        self.assertTrue(upload["transcript"].startswith("Boy!"))
        self.assertLessEqual(len(upload["transcript"]), 120)
        self.assertIn(b'name="asset"', api.posts[0][1])
        self.assertEqual(api.posts[0][2].split(";")[0], "multipart/form-data")
        done = json.loads(api.posts[1][1])
        self.assertEqual(done, {"expectedMediaReviewRevision": 7, "notes": [{"videoId": SECOND, "note": "ما لقيت كلام"}]})
        self.assertEqual(api.posts[1][2], "application/json")

    def test_the_second_result_keeps_its_rank(self):
        api = PrepareApi()
        (prepared, _), _ = prepare(api, {SECOND: [{"start": 0, "end": 4, "text": "Boy"}]})
        self.assertEqual(prepared, 1)
        self.assertEqual(fields_of(api.posts[0][1])["rank"], "1")
        self.assertEqual(json.loads(api.posts[1][1])["notes"], [{"videoId": FIRST, "note": "ما لقيت كلام"}])

    def test_a_cut_shorter_than_three_seconds_is_not_uploaded(self):
        api = PrepareApi()
        (prepared, _), _ = prepare(api, {FIRST: [{"start": 175, "end": 179, "text": "Boy"}]}, cut_seconds=0)
        self.assertEqual(prepared, 0)
        self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE + "/done"])
        notes = json.loads(api.posts[0][1])["notes"]
        self.assertEqual([note["videoId"] for note in notes], [FIRST, SECOND])

    def test_a_refused_upload_stops_the_item_without_done(self):
        for status in (409, 400):
            api = PrepareApi(errors={PREP_BASE: tool.ApiError(status, "no")})
            segments = {FIRST: [{"start": 5, "end": 9, "text": "Boy"}], SECOND: [{"start": 5, "end": 9, "text": "Boy"}]}
            (prepared, failed), _ = prepare(api, segments)
            self.assertEqual(prepared, 0, status)
            self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE], status)

    def test_a_fetch_failure_is_noted_and_done_still_sent(self):
        def fetch(ytdlp, video_id, start_seconds, folder, end_seconds=None):
            if video_id == FIRST:
                raise RuntimeError("yt-dlp: Video unavailable")
            audio = Path(folder) / f"{video_id}.mp3"
            audio.write_bytes(b"ID3")
            return audio, 0

        api = PrepareApi()
        skipped = set()
        (prepared, failed), _ = prepare(api, {SECOND: [{"start": 5, "end": 9, "text": "Boy"}]}, fetch=fetch, skipped=skipped)
        self.assertEqual((prepared, failed), (1, 1))
        self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE, PREP_BASE + "/done"])
        self.assertEqual(json.loads(api.posts[1][1])["notes"], [{"videoId": FIRST, "note": "ما قدرت أجيب المقطع"}])
        self.assertIn(("c", "voice-audio", 7), skipped)

    def test_a_broken_whisper_fails_before_any_fetch(self):
        def broken():
            raise RuntimeError("could not install faster-whisper")

        api = PrepareApi()
        (prepared, failed), fetches = prepare(api, {}, whisper_of=broken)
        self.assertEqual((prepared, failed), (0, 1))
        self.assertEqual(fetches, [])

    def test_a_local_failure_of_the_whole_item_marks_the_slot_done_with_notes(self):
        def crash(python, paths):
            raise RuntimeError("speech detection: Segmentation fault")

        api = PrepareApi()
        skipped = set()
        (prepared, failed), _ = prepare(api, {}, skipped=skipped, speech=crash)
        self.assertEqual((prepared, failed), (0, 1))
        self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE + "/done"])
        self.assertEqual(
            json.loads(api.posts[0][1]),
            {
                "expectedMediaReviewRevision": 7,
                "notes": [
                    {"videoId": FIRST, "note": "ما قدرت أجهّز"},
                    {"videoId": SECOND, "note": "ما قدرت أجهّز"},
                ],
            },
        )
        self.assertIn(("c", "voice-audio", 7), skipped)

    def test_a_failing_done_after_a_local_failure_is_ignored(self):
        def crash(python, paths):
            raise RuntimeError("disk full")

        api = PrepareApi(errors={PREP_BASE + "/done": tool.ApiError(409, "moved")})
        skipped = set()
        (prepared, failed), _ = prepare(api, {}, skipped=skipped, speech=crash)
        self.assertEqual((prepared, failed), (0, 1))
        self.assertIn(("c", "voice-audio", 7), skipped)

    def test_a_server_outage_does_not_mark_the_slot_done(self):
        api = PrepareApi(errors={PREP_BASE: tool.ApiError(503, "deploying")})
        segments = {FIRST: [{"start": 5, "end": 9, "text": "Boy"}]}
        (prepared, failed), _ = prepare(api, segments)
        self.assertEqual((prepared, failed), (0, 1))
        self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE])

    def test_an_api_without_preparation_is_quietly_nothing_to_do(self):
        path = "/admin/content-engine/pending-voice-preparations"
        api = PrepareApi(errors={path: tool.ApiError(404, "Cannot GET")})
        (prepared, failed), fetches = prepare(api, {})
        self.assertEqual((prepared, failed, fetches, api.posts), (0, 0, [], []))

    def test_another_listing_error_still_raises(self):
        path = "/admin/content-engine/pending-voice-preparations"
        api = PrepareApi(errors={path: tool.ApiError(500, "boom")})
        with self.assertRaises(tool.ApiError):
            prepare(api, {})

    def test_a_dry_run_against_an_api_without_preparation_lists_none(self):
        def call(api, token, method, path, body=None, content_type=None):
            if path.endswith("pending-voice-preparations"):
                raise tool.ApiError(404, "Cannot GET")
            return {"data": []}

        out = io.StringIO()
        with mock.patch.object(tool, "call", call), mock.patch.object(tool, "read_token", return_value="t"), \
                contextlib.redirect_stdout(out):
            self.assertEqual(tool.main(["--dry-run"]), 0)
        self.assertIn("0 voice slot(s) to prepare", out.getvalue())

    def test_a_one_shot_run_prepares_one_slot_like_a_watch_pass(self):
        limits = []

        def prepare_pass(*_args, **kwargs):
            limits.append(kwargs.get("limit"))
            return 0, 0

        with mock.patch.object(tool, "run_pass", return_value=(0, 0)), \
                mock.patch.object(tool, "prepare_pass", prepare_pass), \
                mock.patch.object(tool, "read_token", return_value="t"), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(tool.main([]), 0)
        self.assertEqual(limits, [tool.PREPARE_PER_PASS])

    def test_a_skipped_item_is_not_prepared_again(self):
        api = PrepareApi()
        (prepared, failed), fetches = prepare(api, {}, skipped={("c", "voice-audio", 7)})
        self.assertEqual((prepared, failed, fetches, api.posts), (0, 0, [], []))

    def test_at_most_three_results_are_fetched(self):
        videos = [
            {"videoId": c * 11, "downloadUrl": f"https://www.youtube.com/watch?v={c * 11}", "title": c, "seconds": 60}
            for c in "abcde"
        ]
        api = PrepareApi(item=dict(VOICE_ITEM, videos=videos))
        _, fetches = prepare(api, {})
        self.assertEqual([video_id for video_id, _, _ in fetches], ["a" * 11, "b" * 11, "c" * 11])

    def test_speech_segments_runs_this_script_in_the_whisper_python(self):
        calls = []

        def fake_run(command, **kwargs):
            calls.append((command, kwargs))
            return mock.Mock(returncode=0, stdout=json.dumps({"/t/a.mp3": [{"start": 1, "end": 4, "text": "hi"}]}), stderr="")

        with mock.patch.object(tool.subprocess, "run", fake_run):
            found = tool.speech_segments("/venv/bin/python", [Path("/t/a.mp3")])
        command, kwargs = calls[0]
        self.assertEqual(command[0], "/venv/bin/python")
        self.assertEqual(command[2], "--speech-segments")
        self.assertEqual(command[3:], ["/t/a.mp3"])
        self.assertEqual(kwargs.get("timeout"), 600)
        self.assertEqual(found, {"/t/a.mp3": [{"start": 1, "end": 4, "text": "hi"}]})

    def test_speech_segments_failure_raises(self):
        with mock.patch.object(tool.subprocess, "run", return_value=mock.Mock(returncode=1, stdout="", stderr="boom")):
            with self.assertRaises(RuntimeError):
                tool.speech_segments("/venv/bin/python", [Path("/t/a.mp3")])

    def test_transcribing_stops_at_the_first_usable_segment(self):
        seen = []

        def segments():
            for start, end, text in [(0, 1, "uh"), (3, 7, "Boy"), (10, 14, "never read")]:
                seen.append(start)
                yield mock.Mock(start=start, end=end, text=text)

        model = mock.Mock()
        model.transcribe.return_value = (segments(), mock.Mock())
        found = tool.first_speech(model, "samples")
        self.assertEqual(found, [{"start": 0, "end": 1, "text": "uh"}, {"start": 3, "end": 7, "text": "Boy"}])
        self.assertEqual(seen, [0, 3])
        model.transcribe.assert_called_once_with("samples", vad_filter=True)

    def test_cut_clip_cuts_eight_seconds_and_measures_it(self):
        commands = []

        def fake_run(command, **_):
            commands.append(command)
            if command[0] == "ffprobe":
                return mock.Mock(returncode=0, stdout="7.98\n", stderr="")
            Path(command[-1]).write_bytes(b"ID3")
            return mock.Mock(returncode=0, stdout="", stderr="")

        with mock.patch.object(tool.subprocess, "run", fake_run), tempfile.TemporaryDirectory() as temp:
            seconds = tool.cut_clip(Path(temp) / "a.mp3", 4.7, Path(temp) / "a-clip.mp3")
        cut = commands[0]
        self.assertEqual(cut[0], "ffmpeg")
        self.assertEqual(cut[cut.index("-ss") + 1], "4.7")
        self.assertEqual(cut[cut.index("-t") + 1], "8")
        self.assertIn("96k", cut)
        self.assertAlmostEqual(seconds, 7.98)

    def test_a_short_cut_counts_as_no_clip(self):
        def fake_run(command, **_):
            if command[0] == "ffprobe":
                return mock.Mock(returncode=0, stdout="2.5\n", stderr="")
            Path(command[-1]).write_bytes(b"ID3")
            return mock.Mock(returncode=0, stdout="", stderr="")

        with mock.patch.object(tool.subprocess, "run", fake_run), tempfile.TemporaryDirectory() as temp:
            self.assertEqual(tool.cut_clip(Path(temp) / "a.mp3", 175, Path(temp) / "a-clip.mp3"), 0)

    def test_ensure_whisper_installs_only_when_missing(self):
        for importable, installs in ((True, 0), (False, 1)):
            calls = []

            def fake_run(command, **_):
                calls.append(command)
                if "-c" in command:
                    return mock.Mock(returncode=0 if importable or len(calls) > 2 else 1, stdout="", stderr="")
                return mock.Mock(returncode=0, stdout="", stderr="")

            with tempfile.TemporaryDirectory() as temp:
                venv = Path(temp) / "venv"
                (venv / "bin").mkdir(parents=True)
                (venv / "bin" / "python").write_text("")
                (venv / "bin" / "pip").write_text("")
                with mock.patch.object(tool, "VENV", venv), mock.patch.object(tool.subprocess, "run", fake_run):
                    python = tool.ensure_whisper()
                self.assertEqual(python, str(venv / "bin" / "python"))
            pip = [command for command in calls if "install" in command]
            self.assertEqual(len(pip), installs)
            if pip:
                self.assertIn("faster-whisper", pip[0])
                self.assertNotIn("--upgrade", pip[0])

    def test_a_watch_pass_prepares_only_one_slot(self):
        other = dict(VOICE_ITEM, candidateId="d")
        api = PrepareApi(items=[VOICE_ITEM, other])
        _, fetches = prepare(api, {}, limit=1)
        self.assertEqual([path for path, _, _ in api.posts], [PREP_BASE + "/done"])
        self.assertEqual(len(fetches), 2)
        api = PrepareApi(items=[VOICE_ITEM, other])
        prepare(api, {})
        self.assertEqual(len(api.posts), 2)

    def test_the_watch_loop_fetches_chosen_clips_before_each_one_slot_preparation(self):
        passes = []

        def run_pass(*_args, **_kwargs):
            passes.append("fetch")
            return 0, 0

        def prepare_pass(*_args, **kwargs):
            passes.append(("prepare", kwargs.get("limit")))
            return 0, 0

        sleeps = []

        def sleep(_):
            sleeps.append(1)
            if len(sleeps) >= 3:
                raise KeyboardInterrupt

        with mock.patch.object(tool, "run_pass", run_pass), mock.patch.object(tool, "prepare_pass", prepare_pass), \
                mock.patch.object(tool, "read_token", return_value="t"), mock.patch.object(tool.time, "sleep", sleep), \
                contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaises(KeyboardInterrupt):
                tool.main(["--watch", "10"])
        self.assertEqual(passes, ["fetch", ("prepare", 1)] * 3)

    def test_a_preparation_failure_never_stops_watching(self):
        passes = []

        def run_pass(*_args, **_kwargs):
            passes.append("fetch")
            return 0, 0

        def prepare_pass(*_args, **_kwargs):
            passes.append("prepare")
            raise RuntimeError("whisper exploded")

        sleeps = []

        def sleep(_):
            sleeps.append(1)
            if len(sleeps) >= 2:
                raise KeyboardInterrupt

        with mock.patch.object(tool, "run_pass", run_pass), mock.patch.object(tool, "prepare_pass", prepare_pass), \
                mock.patch.object(tool, "read_token", return_value="t"), mock.patch.object(tool.time, "sleep", sleep), \
                contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaises(KeyboardInterrupt):
                tool.main(["--watch", "10"])
        self.assertEqual(passes, ["fetch", "prepare", "fetch", "prepare"])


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
