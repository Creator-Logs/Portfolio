"""Leave-one-athlete-out check of volatyc's flight detector (apps/modules/jumps/flight.py).

Train: grid-search the detector's thresholds on every hand-marked jump EXCEPT the held-out athlete's, plus the
no-jump windows (false flights must stay <= 15%, the repo's own regression bar). Objective: most flights within
30 ms of the hand marks, then lowest median error. Test: the chosen setting on the held-out athlete only.
Run with the volatyc apps venv:  python scripts/media/loao_flight.py <path to volatyc/apps> "<held-out athlete>"
Result used on the IMU page (2026-12-11, held out: Harris Koo): 23/23 found, 21/23 within 30 ms, median 9.5 ms,
median height error 1.78 cm. Writes loao_result.json next to this script.
"""
import hashlib
import itertools
import json
import math
import sys
from pathlib import Path

import numpy as np

APPS = Path(sys.argv[1]).resolve()
HELD = sys.argv[2]
sys.path.insert(0, str(APPS))
import modules.jumps.flight as F  # noqa: E402

G = F.G
_lp = F.lowpass
_cache = {}


def cached_lowpass(x, fs, fc=F.LPF_HZ):
    a = np.ascontiguousarray(x, dtype=np.float64)
    k = (hashlib.blake2b(a.tobytes(), digest_size=16).digest(), fs, fc)
    if k not in _cache:
        _cache[k] = _lp(a, fs, fc)
    return _cache[k]


F.lowpass = cached_lowpass

jumps, negs = [], []  # (athlete, take_off, landing, cols) / (athlete, cols)
for d in sorted((APPS / "labelled_data").glob("2*")):
    L = json.loads((d / "labels.json").read_text(encoding="utf-8"))
    who = L["session"]["athlete"]["name"]
    z = np.load(d / "imu.npz")
    t = z["t"]

    def cols(a, b):
        return (t[a:b], z["az"][a:b], np.sqrt(z["ax"][a:b] ** 2 + z["ay"][a:b] ** 2 + z["az"][a:b] ** 2), z["av"][a:b] + G)

    for w in L["events"]:
        m = {k["type"]: k["t"] for k in w.get("markers", [])}
        if "take_off" in m and "landing" in m:
            a, b = np.searchsorted(t, [min(w["t_start"], m["take_off"] - 1), max(w["t_end"], m["landing"] + 1)])
            jumps.append((who, m["take_off"], m["landing"], cols(a, b)))
        elif w.get("jump_type") == "no_jump":
            negs.append((who, cols(*np.searchsorted(t, [w["t_start"], w["t_end"]]))))

train = [j for j in jumps if j[0] != HELD]
test = [j for j in jumps if j[0] == HELD]
train_negs = [n for n in negs if n[0] != HELD]
print(f"train jumps {len(train)} ({sorted({j[0] for j in train})}), no-jump {len(train_negs)}; test jumps {len(test)} ({HELD})")

GRID = {
    "PUSH_G": [1.0, 1.25, 1.5, 1.75, 2.0],
    "PUSH_S": [0.2, 0.3, 0.4],
    "PLUNGE_S": [0.02, 0.04, 0.06],
    "ONSET_G": [0.8, 1.0, 1.2],
    "ONSET_MAX_S": [0.08, 0.12, 0.16],
    "FREE_FALL_G": [0.25, 0.35, 0.45],
}
DEFAULT = {k: getattr(F, k) for k in GRID}


def apply(p):
    for k, v in p.items():
        setattr(F, k, v)


def score(js):
    errs, herrs = [], []
    for _, to, la, c in js:
        f = F.find_flight(*c)
        if f is None:
            errs.append(math.inf)
            herrs.append(math.inf)
            continue
        T = la - to
        errs.append(abs(f.flight_s - T))
        herrs.append(abs(f.height_m - G * T * T / 8))
    return np.array(errs), np.array(herrs)


def fp(ns):
    return sum(F.find_flight(*c) is not None for _, c in ns)


best = None
for vals in itertools.product(*GRID.values()):
    p = dict(zip(GRID, vals))
    apply(p)
    if fp(train_negs) > 0.15 * len(train_negs):
        continue
    e, _ = score(train)
    key = (int(np.sum(e <= 0.030)), -float(np.median(e)))
    if best is None or key > best[0]:
        best = (key, p)
print("chosen on train:", best[1], "train within 30 ms:", best[0][0], "/", len(train), "median", -best[0][1])


def report(name, p):
    apply(p)
    e, h = score(test)
    found = np.isfinite(e)
    print(f"[{name}] test {HELD}: found {found.sum()}/{len(test)}; within 30 ms {np.sum(e <= 0.030)}; "
          f"within 40 ms {np.sum(e <= 0.040)}; median flight err {np.median(e[found]) * 1000:.1f} ms; "
          f"p90 {np.percentile(e[found], 90) * 1000:.1f} ms; worst {e[found].max() * 1000:.1f} ms; "
          f"median height err {np.median(h[found]) * 100:.2f} cm ({np.median(h[found]) / 0.0254:.2f} in); "
          f"mean true flight {np.mean([la - to for _, to, la, _ in test]) * 1000:.0f} ms")
    return e, h


report("LOAO (tuned without held-out)", best[1])
report("repo defaults (tuned on all incl. held-out)", DEFAULT)
json.dump({"held_out": HELD, "params": best[1], "n_train": len(train), "n_test": len(test)},
          open(Path(__file__).with_name("loao_result.json"), "w"), indent=1)
