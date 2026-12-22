#!/bin/sh
# Rebuild static/cv/George-Clarke-CV.pdf from cv/cv.html using headless Chrome.
# Usage: cv/build.sh        (set CHROME to use a different Chrome/Chromium binary)
set -eu

root=$(cd "$(dirname "$0")/.." && pwd)
chrome=${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
profile=$(mktemp -d)
out="$root/static/cv/George-Clarke-CV.pdf"

mkdir -p "$root/static/cv"
# The time budget gives the web fonts a chance to load before the page is printed.
"$chrome" --headless=new --disable-gpu --user-data-dir="$profile" \
  --virtual-time-budget=10000 --no-pdf-header-footer \
  --print-to-pdf="$out" "file://$root/cv/cv.html"
echo "Built $out"
