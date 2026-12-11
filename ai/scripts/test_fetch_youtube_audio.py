import unittest

from fetch_youtube_audio import attempt_key, is_video_id, multipart, plan_section


class FetchYoutubeAudioTest(unittest.TestCase):
    def test_video_id_is_eleven_safe_characters(self):
        self.assertTrue(is_video_id("dQw4w9WgXcQ"))
        self.assertFalse(is_video_id("dQw4w9WgXcQ; rm -rf ~"))
        self.assertFalse(is_video_id("--exec"))
        self.assertFalse(is_video_id(None))

    def test_default_section_is_the_opening(self):
        self.assertEqual(plan_section(None), (150, 96))
        self.assertEqual(plan_section(20), (150, 96))

    def test_a_late_start_fetches_further_at_a_lower_bitrate(self):
        self.assertEqual(plan_section(200), (260, 96))
        self.assertEqual(plan_section(400), (460, 64))

    def test_a_start_too_far_in_is_refused(self):
        with self.assertRaises(ValueError):
            plan_section(700)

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


if __name__ == "__main__":
    unittest.main()
