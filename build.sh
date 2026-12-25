#!/usr/bin/env bash
# Builds both versions of Next Chess Move from src/:
#   next-move.html     the single-file Claude artifact
#   site/index.html    the website page (plus lib/prompts.js for the server function)
set -euo pipefail
cd "$(dirname "$0")"

# app.html with the piece images, board-reader weights and prompt templates put in place
# The build date and time, shown at the bottom of the page, to tell an old upload from a new one
BUILD="$(date '+%Y-%m-%d %H:%M')"
# "inline ext" leaves the photo reader out: the website and phone app fetch photo-model.js when a photo is first read
inline() {
  awk -v build="$BUILD" -v ext="${1:-}" '
    { sub(/\r$/, "") }  # Windows line endings would hide the markers below on Mac and Linux
    $0 == "/*PHOTO_MODEL*/" && ext != "" { next }
    $0 == "/*PIECES*/"      { while ((getline l < "src/pieces.js") > 0) print l; next }
    $0 == "/*SOUNDS*/"      { while ((getline l < "src/sounds.js") > 0) print l; next }
    $0 == "/*BOARD_MODEL*/" { while ((getline l < "src/board-model.js") > 0) print l; next }
    $0 == "/*PHOTO_MODEL*/" { while ((getline l < "src/photo-model.js") > 0) print l; next }
    $0 == "/*PROMPTS*/"     { while ((getline l < "src/prompts.js") > 0) print l; next }
    $0 == "/*I18N*/"        { while ((getline l < "src/i18n.js") > 0) print l; next }
    $0 == "/*HERO3D*/"      { while ((getline l < "src/hero3d.js") > 0) print l; next }
    { gsub(/__BUILD__/, build); print }
  ' src/app.html
}

inline > next-move.html

# The site head carries the title and meta tags, so drop the artifact's own head lines (everything before <style>)
{ cat src/site-head.html; inline ext | sed -n '/^<style>/,$p'; printf '</body>\n</html>\n'; } > site/index.html

mkdir -p lib
{ cat src/prompts.js; printf '\nexport { scanPrompt, explainPrompt };\n'; } > lib/prompts.js

# The phone app (app/www): works offline, so fonts and chess.js come from the app itself
rm -rf app/www
mkdir -p app/www
{ cat src/app-head.html; inline ext | sed -n '/^<style>/,$p' | sed -e 's#https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js#js/chess.min.js#' -e 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#js/three.min.js#'; printf '</body>\n</html>\n'; } > app/www/index.html
cp -r app/static/. app/www/
cp -r site/engine app/www/engine
cp src/photo-model.js site/photo-model.js
cp site/privacy.html site/icon.svg site/photo-model.js app/www/

echo "Built next-move.html, site/index.html, app/www and lib/prompts.js"
