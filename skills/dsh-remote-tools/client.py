#!/usr/bin/env python3
"""Private DSH client. Credentials are read only from the current environment."""
import argparse
import base64
import hashlib
import json
import tempfile
import os
from pathlib import Path
import re
import sys
import urllib.error
import urllib.request
import uuid


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def call(action, data):
    url = os.environ.get("DSH_REMOTE_URL", "").rstrip("/")
    if not re.fullmatch(r"https://[a-zA-Z0-9-]+\.[a-zA-Z0-9-]+\.ts\.net", url):
        raise ValueError("Set DSH_REMOTE_URL to the full https://machine.tailnet.ts.net origin")
    key = os.environ.get("DSH_REMOTE_KEY", "")
    if not key or "\n" in key or "\r" in key:
        raise ValueError("Missing DSH_REMOTE_KEY binding")
    req = urllib.request.Request(url + "/v1/" + action, json.dumps(data, ensure_ascii=False).encode(),
                                 {"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    opener = urllib.request.build_opener(NoRedirect())
    try:
        with opener.open(req, timeout=110) as response:
            return json.load(response)["value"]
    except urllib.error.HTTPError as exc:
        try:
            error = json.loads(exc.read(2048)).get("error", "")
        except (ValueError, AttributeError):
            error = ""
        if not re.fullmatch(r"[a-zA-Z0-9_\-]{1,95}", str(error)):
            error = "check host, Serve and credential scope"
        raise SystemExit(f"HTTP {exc.code} {error}") from None


def attachments(turn):
    """Download only this turn's files into a new private, non-project directory."""
    directory = Path(tempfile.mkdtemp(prefix="relay-", dir="/tmp"))
    files = []
    count, total = 1, 0
    try:
        while len(files) < count:
            index = len(files)
            def fetch(offset):
                return call("attachment", {"id": turn, "index": index, "offset": offset})

            part = fetch(0)
            count, size = part["count"], part["size"]
            total += size
            if not (index < count <= 10 and size > 0 and total <= 10 * 1024 * 1024):
                raise ValueError("Invalid attachment limits")
            name = part["name"]
            suffix = Path(name).suffix
            path = directory / (str(index + 1) + (suffix if re.fullmatch(r"\.[A-Za-z0-9]{1,12}", suffix) else ""))
            digest = hashlib.sha256()
            expected = part["digest"]
            with path.open("xb") as dest:
                while True:
                    data = base64.b64decode(part["data"], validate=True)
                    if not data or dest.tell() + len(data) > size:
                        raise ValueError("Invalid attachment chunk")
                    digest.update(data)
                    dest.write(data)
                    if dest.tell() == size:
                        break
                    part = fetch(dest.tell())
            if digest.hexdigest() != expected:
                raise ValueError("Attachment checksum mismatch")
            files.append({"name": name, "path": str(path), "size": size})
        return files
    except BaseException:
        for child in directory.iterdir():
            child.unlink()
        directory.rmdir()
        raise


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices="health bash jobs poll cancel list read write edit preview agents agent result reply attachments".split())
    parser.add_argument("json", nargs="?", default="{}", help="JSON object or - for stdin")
    parser.add_argument("--turn", help="turn ID for reply or attachments")
    parser.add_argument("--jpeg", type=Path, help="create new JPEG from preview")
    args = parser.parse_args()
    if args.action == 'attachments':
        if args.json != '{}' or args.jpeg or not re.fullmatch(r'[a-f0-9]{32}', args.turn or ''):
            parser.error('attachments requires --turn with a 32-character turn ID')
        print(json.dumps(attachments(args.turn), ensure_ascii=False))
        return
    if args.turn is not None:
        if args.action != "reply" or args.json != "{}" or not re.fullmatch(r"[a-f0-9]{32}", args.turn):
            parser.error("--turn requires reply and a 32-character turn ID")
        answer = sys.stdin.buffer.read(65537)
        if not answer.strip() or len(answer) > 65536 or b"\0" in answer:
            parser.error("expected 1 to 65536 bytes of plain text")
        data = {"id": args.turn, "text": answer.decode("utf8")}
    else:
        data = json.loads(sys.stdin.read() if args.json == "-" else args.json)
    if not isinstance(data, dict):
        parser.error("JSON object required")
    if args.jpeg:
        if args.action != "preview":
            parser.error("--jpeg requires preview")
        data["screenshot"] = True
    if args.action == "bash":
        data.setdefault("requestId", uuid.uuid4().hex)
    try:
        value = call(args.action, data)
    except (OSError, ValueError, KeyError):
        if args.action == "bash":
            print("Check jobs before retrying. requestId:", data["requestId"], file=sys.stderr)
        raise
    if args.jpeg:
        image = base64.b64decode(value.pop("jpeg"), validate=True)
        with args.jpeg.open("xb") as dest:
            dest.write(image)
    print(json.dumps(value, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, TypeError) as exc:
        raise SystemExit(str(exc) if type(exc) is ValueError else "Invalid JSON response or argument") from None
    except OSError:
        raise SystemExit("Connection or file error. Check URL, VPN, HTTPS trust, local grant and output path.") from None
