#!/usr/bin/env python3
"""Send an instant iOS push via Bark, tapping opens the right profile.

Usage:
  BARK_KEY=xxxx python3 notify.py <profile-name> <title> <body>

Bark is a free App Store app; its key is shown on its home screen.
The push is grouped by profile and opens webprofiles://profile/<name>.
"""
import json
import os
import sys
import urllib.parse
import urllib.request

def main() -> int:
    if len(sys.argv) < 4:
        print(__doc__)
        return 2
    key = os.environ.get("BARK_KEY", "")
    if not key:
        print("BARK_KEY is not set", file=sys.stderr)
        return 2
    profile, title, body = sys.argv[1], sys.argv[2], " ".join(sys.argv[3:])
    payload = {
        "device_key": key,
        "title": f"{profile}: {title}",
        "body": body,
        "group": profile,
        "url": "webprofiles://profile/" + urllib.parse.quote(profile),
    }
    req = urllib.request.Request(
        "https://api.day.app/push",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        print(resp.read().decode())
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
