"""Identify the owner of a new Telegram bot without sending a token to any third-party bot."""
import getpass
import json
import re
import secrets
import sys
import time
import urllib.request


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def main():
    if not sys.stdin.isatty():
        sys.exit("Use an interactive terminal.")
    token = getpass.getpass("New bot token (hidden): ").strip()
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token):
        sys.exit("Invalid token format.")
    opener = urllib.request.build_opener(NoRedirect)

    def call(method, **params):
        req = urllib.request.Request(
            "https://api.telegram.org/bot" + token + "/" + method,
            json.dumps(params).encode(),
            {"Content-Type": "application/json"},
        )
        with opener.open(req, timeout=25) as response:
            result = json.load(response)
        if not result.get("ok"):
            sys.exit("Telegram rejected the request.")
        return result["result"]

    name = call("getMe")["username"]
    if call("getWebhookInfo").get("url"):
        sys.exit("A webhook is already registered. Use a fresh bot.")
    challenge = "/start " + secrets.token_hex(12)
    print("From your own Telegram account, send this privately to @" + name)
    print(challenge, flush=True)
    deadline = time.monotonic() + 180
    offset = 0
    while time.monotonic() < deadline:
        for update in call("getUpdates", timeout=12, offset=offset):
            offset = update["update_id"] + 1
            message = update.get("message", {})
            chat = message.get("chat", {})
            sender = message.get("from", {})
            if (message.get("text") == challenge and chat.get("type") == "private"
                    and chat.get("id") == sender.get("id") and not sender.get("is_bot")):
                print("OWNER_ID =", sender["id"])
                return
    sys.exit("No matching private message received. Try again.")


if __name__ == "__main__":
    try:
        main()
    except (Exception, KeyboardInterrupt):
        sys.exit("Stopped. Check the connection and token. No credentials were printed.")
