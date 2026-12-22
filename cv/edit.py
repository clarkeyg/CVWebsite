"""Click-and-type editor for the CV. Runs on this computer only.

    python3 cv/edit.py        then open http://localhost:5055

Shows cv/cv.html as an editable page. Saving writes the text back to cv.html and
runs build.sh to rebuild static/cv/George-Clarke-CV.pdf. Nothing is published:
commit, push and deploy the two files as usual when you are happy with them.
"""

import json
import os
import re
import secrets
import subprocess
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, "cv.html")
PDF = os.path.join(HERE, "..", "static", "cv", "George-Clarke-CV.pdf")
PORT = int(os.environ.get("PORT", "5055"))

# Sent with every save, so another website open in the browser cannot post here.
TOKEN = secrets.token_urlsafe(24)

BODY = re.compile(r"(<body>)(.*)(</body>)", re.S)
ALLOWED = set("header section div h1 h2 h3 p span a ul li dl dt dd br b strong i em".split())


class Checker(HTMLParser):
    """Finds anything in the saved text that is not plain CV markup."""

    def __init__(self):
        super().__init__()
        self.problem = None

    def handle_starttag(self, tag, attrs):
        if tag not in ALLOWED:
            self.problem = "a <{}> tag".format(tag)
        for name, value in attrs:
            if name not in ("class", "href"):
                self.problem = "a {} attribute".format(name)
            elif name == "href" and not re.match(r"(https?://|mailto:|tel:)", value or ""):
                self.problem = "a link that is not a web or email address"


def read_source():
    with open(SOURCE, encoding="utf-8") as fh:
        return fh.read()


def save(body):
    """Write the edited body into cv.html, rebuild the PDF, return its page count."""
    checker = Checker()
    checker.feed(body)
    if checker.problem:
        raise ValueError("The text contains {}, so it was not saved.".format(checker.problem))
    if "<h1" not in body:
        raise ValueError("The CV looks empty, so it was not saved.")
    page = BODY.sub(lambda m: m[1] + "\n" + body.strip() + "\n" + m[3], read_source(), count=1)
    temporary = SOURCE + ".tmp"
    with open(temporary, "w", encoding="utf-8") as fh:
        fh.write(page)
    os.replace(temporary, SOURCE)
    built = subprocess.run(["sh", os.path.join(HERE, "build.sh")], capture_output=True, text=True, timeout=60)
    if built.returncode:
        raise RuntimeError("Your text is saved, but the PDF could not be rebuilt.")
    with open(PDF, "rb") as fh:
        return len(re.findall(rb"/Type\s*/Page\b", fh.read()))


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, content, mimetype):
        data = content if isinstance(content, bytes) else content.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", mimetype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def local(self):
        """Only answer to this computer's own names, whatever a DNS record says."""
        return self.headers.get("Host", "").rsplit(":", 1)[0] in ("localhost", "127.0.0.1")

    def do_GET(self):
        path = self.path.split("?")[0]
        if not self.local():
            self.reply(403, "Local use only", "text/plain")
        elif path == "/":
            with open(os.path.join(HERE, "edit.html"), encoding="utf-8") as fh:
                self.reply(200, fh.read().replace("%TOKEN%", TOKEN), "text/html; charset=utf-8")
        elif path == "/cv":
            self.reply(200, read_source(), "text/html; charset=utf-8")
        elif path == "/pdf":
            with open(PDF, "rb") as fh:
                self.reply(200, fh.read(), "application/pdf")
        else:
            self.reply(404, "Not found", "text/plain")

    def do_POST(self):
        if not self.local() or not secrets.compare_digest(self.headers.get("X-Token", ""), TOKEN):
            return self.reply(403, json.dumps({"error": "Reload this page, then save again."}), "application/json")
        if self.path != "/save":
            return self.reply(404, "{}", "application/json")
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 500_000:
                raise ValueError("That is too much text for a CV.")
            pages = save(json.loads(self.rfile.read(length))["body"])
            self.reply(200, json.dumps({"pages": pages}), "application/json")
        except (ValueError, KeyError) as error:
            self.reply(400, json.dumps({"error": str(error)}), "application/json")
        except (RuntimeError, OSError, subprocess.SubprocessError) as error:
            self.reply(500, json.dumps({"error": str(error)}), "application/json")

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    print("CV editor: http://localhost:{}".format(PORT), flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
