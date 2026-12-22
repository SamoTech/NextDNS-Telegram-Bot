import io
import json
import unittest
from unittest.mock import patch
import owner_id


class OwnerTests(unittest.TestCase):
    def run_helper(self, linked=False):
        def respond(request, timeout):
            method = request.full_url.split("/")[-1]
            message = {"text": "/start testcode", "from": {"id": 123456}}
            result = {
                "getMe": {"username": "ExampleBot"},
                "getWebhookInfo": {"url": "https://example.org" if linked else ""},
                "getUpdates": [
                    {"update_id": 1, "message": {**message, "chat": {"type": "group", "id": -1}}},
                    {"update_id": 2, "message": {**message, "chat": {"type": "private", "id": 123456}}},
                ],
            }[method]
            return io.BytesIO(json.dumps({"ok": True, "result": result}).encode())

        with patch("sys.stdin.isatty", return_value=True), patch("getpass.getpass", return_value="1:fake"), \
             patch("secrets.token_hex", return_value="testcode"), patch("sys.stdout", new_callable=io.StringIO) as output, \
             patch("urllib.request.build_opener") as opener:
            opener.return_value.open.side_effect = respond
            owner_id.main()
            return output.getvalue()

    def test_owner(self):
        output = self.run_helper()
        self.assertIn("OWNER_ID = 123456", output)
        self.assertNotIn("1:fake", output)

    def test_refuses_linked_bot(self):
        with self.assertRaisesRegex(SystemExit, "webhook"):
            self.run_helper(True)


if __name__ == "__main__":
    unittest.main()
