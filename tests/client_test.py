import importlib.util
import tempfile
import io
import os
from pathlib import Path
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location(
    "remote", Path(__file__).resolve().parents[1] / "skills/dsh-remote-tools/client.py"
)
client = importlib.util.module_from_spec(spec)
spec.loader.exec_module(client)


@patch.dict(os.environ, {"DSH_REMOTE_URL": "https://insp.example.ts.net", "DSH_REMOTE_KEY": "fake"})
class ClientTests(unittest.TestCase):
    def test_attachments(self):
        part = {"name": "../../test.png", "count": 1, "size": 2,
                "digest": client.hashlib.sha256(b"ab").hexdigest()}
        with tempfile.TemporaryDirectory() as parent:
            folder = Path(parent) / "private"
            folder.mkdir()
            with patch.object(client.tempfile, "mkdtemp", return_value=str(folder)), \
                    patch.object(client, "call", side_effect=[dict(part, data="YQ=="), dict(part, data="Yg==")]):
                result = client.attachments("a" * 32)
            path = Path(result[0]["path"])
            self.assertEqual(path, folder / "1.png")
            self.assertEqual(path.read_bytes(), b"ab")

    def test_attachments_cleanup_on_mismatch(self):
        part = {"name": "x", "count": 1, "size": 1, "digest": "invalid", "data": "YQ=="}
        with tempfile.TemporaryDirectory() as parent:
            folder = Path(parent) / "private"
            folder.mkdir()
            with patch.object(client.tempfile, "mkdtemp", return_value=str(folder)), \
                    patch.object(client, "call", return_value=part), self.assertRaises(ValueError):
                client.attachments("a" * 32)
            self.assertFalse(folder.exists())

    @patch("urllib.request.build_opener")
    @patch("sys.stdout", new_callable=io.StringIO)
    @patch("sys.argv", ["client.py", "reply", "--turn", "a" * 32])
    def test_reply(self, stdout, build):
        build.return_value.open.return_value = io.BytesIO(b'{"ok":true,"value":{"accepted":true}}')
        with patch("sys.stdin", io.TextIOWrapper(io.BytesIO("回复".encode()))):
            client.main()
        req = build.return_value.open.call_args.args[0]
        self.assertEqual(client.json.loads(req.data), {"id": "a"*32, "text": "回复"})

    @patch("urllib.request.build_opener")
    def test_request(self, build):
        opener = build.return_value
        opener.open.return_value = io.BytesIO(b'{"ok":true,"value":{"write":false}}')
        self.assertFalse(client.call("health", {})["write"])
        req = opener.open.call_args.args[0]
        self.assertEqual(req.full_url, "https://insp.example.ts.net/v1/health")
        self.assertEqual(req.get_header("Authorization"), "Bearer fake")
        self.assertEqual(req.get_method(), "POST")
        self.assertIsNone(build.call_args.args[0].redirect_request())

    @patch("sys.stdout", new_callable=io.StringIO)
    @patch("sys.argv", ["client.py", "bash", '{"command":"printf ok"}'])
    @patch("urllib.request.build_opener")
    def test_bash(self, build, stdout):
        opener = build.return_value
        opener.open.return_value = io.BytesIO(b'{"ok":true,"value":{"exitCode":0}}')
        client.main()
        req = opener.open.call_args.args[0]
        self.assertEqual(req.full_url, "https://insp.example.ts.net/v1/bash")
        data = client.json.loads(req.data)
        self.assertEqual(data["command"], "printf ok")
        self.assertRegex(data["requestId"], r"^[a-f0-9]{32}$")
        self.assertEqual(client.json.loads(stdout.getvalue()), {"exitCode": 0})

    @patch("urllib.request.build_opener")
    def test_reject_other_origins(self, build):
        for url in ("http://insp.example.ts.net", "https://bad.com", "https://foo.ts.net@bad.com"):
            os.environ["DSH_REMOTE_URL"] = url
            with self.assertRaises(ValueError):
                client.call("health", {})
        build.assert_not_called()

    @patch("urllib.request.build_opener")
    def test_dont_echo_proxy_error(self, build):
        build.return_value.open.side_effect = urllib.error.HTTPError(
            "https://insp.example.ts.net", 401, "Unauthorized", {}, io.BytesIO(b"<html>fake</html>")
        )
        with self.assertRaises(SystemExit) as exc:
            client.call("health", {})
        self.assertNotIn("fake", str(exc.exception))


if __name__ == "__main__":
    unittest.main()
