"""Web assets for the IMU page's jump section (components/imu/JumpSection.tsx) from one jump in a volatyc session.

Run with the volatyc apps venv, from the portfolio root:
  <volatyc>/apps/.venv/Scripts/python.exe scripts/media/jump_assets.py <volatyc/apps> <session> <window_start_s> <window_end_s>
The window is where flight.py looks for the jump (use a candidate-sized window, ~6 s: a short one can cut the landing
off and give a wrong flight). Writes into public/project_media/athletic-load-management/:
  jump-clip.mp4 / .webm  2.7 s, starting 1.33 s before take-off. Re-timed frame by frame from each frame's exposure
                         time (read_session): session videos are saved at a nominal 30 fps even when frames arrived
                         unevenly, so playing them as-is drifts out of sync with the IMU.
  jump-poster.webp       mid-flight frame
  jump-strip.webp        9 frames at (i + 0.5) × 0.3 s, cropped around the athlete (the rig keeps them centred)
  jump-trace.json        vertical acceleration (+ body axes) at 200 Hz on the clip's clock, flight.py's events
Needs ffmpeg on PATH and sharp (node) for the webp encodes.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

APPS = Path(sys.argv[1]).resolve()
SESSION, WA, WB = sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
sys.path.insert(0, str(APPS))
import modules.jumps.flight as F  # noqa: E402
from modules.sessions.reader import read_session  # noqa: E402

OUT = Path(os.environ.get("JUMP_OUT", "public/project_media/athletic-load-management"))  # JUMP_OUT: preview elsewhere
PRE, DUR = 1.33, 2.7
G = F.G


def run(*a):
    subprocess.run([str(x) for x in a], check=True)


S = read_session(SESSION, APPS / "main" / "sessions")
im, ft = S["imu"], S["frames"]["t"]
t = im["t"]
i0, i1 = np.searchsorted(t, [WA, WB])
f = F.find_flight(t[i0:i1], im["az"][i0:i1], im["amag"][i0:i1], im["vert"][i0:i1] + G)
assert f, "no flight in that window"
T0 = round(f.t_takeoff - PRE, 3)
T1 = T0 + DUR
print(f"take-off {f.t_takeoff:.3f}  landing {f.t_landing:.3f}  T {f.flight_s:.3f} s  h {f.height_m / 0.0254:.1f} in")

# --- the clip, re-timed from the frames' own times ---------------------------------------------------------------
work = Path(tempfile.mkdtemp())
k0, k1 = int(np.searchsorted(ft, T0)) - 1, int(np.searchsorted(ft, T1)) + 1
run("ffmpeg", "-v", "error", "-y", "-i", S["path"] / "video.mp4", "-vf", f"select=between(n\\,{k0}\\,{k1}),scale=1280:-2",
    "-vsync", "0", work / "f%04d.png")
files = sorted(work.glob("f*.png"))
lines = []
for j, p in enumerate(files):
    k = k0 + j
    a, b = max(ft[k], T0), min(ft[k + 1] if k + 1 < len(ft) else ft[k] + 1 / 30, T1)
    if b > a:
        lines.append(f"file '{p.as_posix()}'\nduration {b - a:.5f}")
lines.append(f"file '{files[-1].as_posix()}'")
(work / "list.txt").write_text("\n".join(lines))
run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", work / "list.txt", "-vsync", "cfr", "-r", "30", "-t", DUR,
    "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT / "jump-clip.mp4")
run("ffmpeg", "-v", "error", "-y", "-i", OUT / "jump-clip.mp4", "-an", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "36", OUT / "jump-clip.webm")
mid = (f.t_takeoff + f.t_landing) / 2 - T0
run("ffmpeg", "-v", "error", "-y", "-ss", f"{mid:.3f}", "-i", OUT / "jump-clip.mp4", "-frames:v", "1", "-q:v", "3", work / "poster.jpg")
for i in range(9):
    run("ffmpeg", "-v", "error", "-y", "-ss", f"{(i + 0.5) * DUR / 9:.3f}", "-i", OUT / "jump-clip.mp4", "-frames:v", "1",
        "-vf", "crop=iw*0.4:ih*0.78:iw*0.32:ih*0.04,scale=240:262", work / f"s{i}.png")
run("ffmpeg", "-v", "error", "-y", "-i", work / "s%d.png", "-vf", "tile=9x1", "-frames:v", "1", work / "strip.png")
node = shutil.which("node")
run(node, "-e", f"const s=require('sharp');s('{(work / 'poster.jpg').as_posix()}').webp({{quality:80}}).toFile('{(OUT / 'jump-poster.webp').as_posix()}');"
    f"s('{(work / 'strip.png').as_posix()}').webp({{quality:78}}).toFile('{(OUT / 'jump-strip.webp').as_posix()}')")

# --- the trace on the clip's clock ---------------------------------------------------------------------------------
s, e = np.searchsorted(t, [T0, T1])
lp = lambda x: F.lowpass(x, 400.0)  # noqa: E731
tt = t[s:e]
upg = lp(im["az"][s:e] / G)
c = int(np.searchsorted(tt, f.t_takeoff))
while c > 0 and not (upg[c - 1] > 0 and upg[c] <= 0):  # the 0 g crossing that led to the take-off
    c -= 1
vert = lp(im["vert"][s:e] / G + 1)
li = np.searchsorted(tt, [f.t_landing, f.t_landing + 0.2])
lpk = li[0] + int(np.argmax(vert[li[0]:li[1]]))
r = lambda a: [round(float(x), 3) for x in a[::2]]  # noqa: E731
out = {
    "t0": T0, "duration": DUR, "session": SESSION,
    "t": [round(float(x - T0), 4) for x in tt[::2]],
    "ax": r(lp(im["ax"][s:e] / G)), "ay": r(lp(im["ay"][s:e] / G)), "az": r(upg), "vert": r(vert),
    "events": {"push_start": round(float(tt[c]) - F.PUSH_S - T0, 4), "cross": round(float(tt[c]) - T0, 4),
               "takeoff": round(f.t_takeoff - T0, 4), "landing": round(f.t_landing - T0, 4), "land_peak": round(float(tt[lpk]) - T0, 4)},
    "flight_s": round(f.flight_s, 3), "height_m": round(f.height_m, 3),
    "peaks": {"push_g": round(float(vert[(tt >= tt[c] - 0.3) & (tt < f.t_takeoff)].max()), 1), "landing_g": round(float(vert[lpk]), 1)},
}
(OUT / "jump-trace.json").write_text(json.dumps(out, separators=(",", ":")))
shutil.rmtree(work, ignore_errors=True)
print("events", out["events"], "peaks", out["peaks"])
