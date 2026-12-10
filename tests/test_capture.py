"""The blog refresh keeps pictures it already has and only fetches what is new."""
import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("capture", ROOT / "scripts/capture.py")
capture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(capture)

LINK = "https://wechange.company/some-post/"
SRC = "https://wechange.company/wp-content/uploads/2026/12/pic.png"


class PictureFor(unittest.TestCase):
    def test_keeps_existing_picture_without_downloading(self):
        old = {LINK: "assets/img/blog/some-post.jpg"}
        got = capture.picture_for(LINK, "some-post", SRC, old, exists=lambda rel: True)
        self.assertEqual(got, ("assets/img/blog/some-post.jpg", None))

    def test_new_png_is_saved_as_jpeg(self):
        got = capture.picture_for(LINK, "some-post", SRC, {}, exists=lambda rel: False)
        self.assertEqual(got, ("assets/img/blog/some-post.jpg", SRC))

    def test_new_webp_keeps_its_format(self):
        src = SRC.replace(".png", ".webp")
        got = capture.picture_for(LINK, "some-post", src, {}, exists=lambda rel: False)
        self.assertEqual(got, ("assets/img/blog/some-post.webp", src))

    def test_refetches_when_saved_file_is_gone(self):
        old = {LINK: "assets/img/blog/some-post.jpg"}
        got = capture.picture_for(LINK, "some-post", SRC, old, exists=lambda rel: False)
        self.assertEqual(got, ("assets/img/blog/some-post.jpg", SRC))

    def test_no_picture_anywhere(self):
        self.assertEqual(capture.picture_for(LINK, "some-post", None, {}, exists=lambda rel: False), (None, None))

    def test_hebrew_slug_becomes_readable_file_name(self):
        rel, _ = capture.picture_for(LINK, "%d7%a9%d7%9c%d7%95%d7%9d", SRC, {}, exists=lambda rel: False)
        self.assertEqual(rel, "assets/img/blog/שלום.jpg")


if __name__ == "__main__":
    unittest.main()
