#!/usr/bin/env bash
# Landing hero floating render (transparent, Cycles) -> public/project_media/landing/renders/<slug>.webp
#   scripts/renders/hero.sh <slug>          (config: scripts/renders/hero/<slug>.json)
set -euo pipefail
cd "$(dirname "$0")/../.."
slug="$1"
blender="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
py=".venv-models/Scripts/python"; [ -x "$py" ] || py=".venv-models/bin/python"
png="assets-src/renders/hero-$slug.png"
out="public/project_media/landing/renders/$slug.webp"
mkdir -p assets-src/renders public/project_media/landing/renders
"$blender" -b --factory-startup -P scripts/renders/render_product.py -- \
  "scripts/renders/hero/$slug.json" "assets-src/trinkets/processed/$slug.glb" "$(pwd)/$png" 2>&1 | grep -E "^\[render\]|Error|Traceback"
# crop to the product (+4 % margin), cap at 1000 px, keep alpha
"$py" -I -c "
import sys; from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA')
x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 4 else 0).getbbox()
p = int(0.04 * max(x1 - x0, y1 - y0))
im = im.crop((max(0, x0 - p), max(0, y0 - p), min(im.width, x1 + p), min(im.height, y1 + p)))
im.thumbnail((1000, 1000), Image.LANCZOS)
im.save(sys.argv[2], 'WEBP', quality=88, method=6)
print(im.size)" "$png" "$out"
ls -la "$out"
rm -rf .next/cache/images .next/dev/cache/images
