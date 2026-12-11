# Project: IMU Jump Wearable + Tracking Camera Rig

> Route: `/projects/athletic-load-management` (old slug kept so the landing links resolve) · Order: **03**
> **Status: done (Ansh, 2026-12-11).** This file now lists only what was NOT built, for possible future additions.
> Built page: `app/projects/athletic-load-management/page.tsx`, sections in `components/imu/`, copy and every number's
> source in `content/imu-wearable.ts`. Each new item: run its STEP 0 (ask Ansh, wait), build, then remove it from here.

## Page rules (for anything added)

- Ansh screen-shares this page in hiring calls: it must scan visually (photos, CAD, diagrams, real data), few paragraphs.
  Engineering focus; no business / market / pricing; not company-branded; no product name ("Impulse", "Volatyc").
- Plain hyphens, no em dashes, no hype words, no hedging on Ansh's figures. First person is fine (Ansh built every part).
- No invented numbers; never use the resume's jump numbers (0.95 F1 / 2.5 cm / 200+ jumps / 6 athletes).
- Tokens and components from `DESIGN.md` only. Sections alternate light / dark. No section index, no big-number row.
- Current page order: 00 hero, 01 system, 02 board, 03 rig CAD, 04 power, 05 signal to jump, then the next project.

## Sources

| Source | Where | Use for |
|---|---|---|
| Codebase | `C:\Users\anshg\Desktop\volatyc` | Firmware, protocols, hardware notes, recorded data |
| `docs/HARDWARE.md`, `docs/PROTOCOLS.md` | volatyc repo | Wearable / rig hardware, enclosure requirements; BLE packet format, status counters |
| `firmware/wearable/`, `firmware/pan_tilt_arm/` | volatyc repo | Wearable pipeline (`i2c_bus` → `bmi088` → `orientation` → `imu_stream` → `ble_service`); rig firmware |
| `apps/main/sessions/<id>/` | volatyc repo | Recorded sessions (video, IMU, events, `meta.json` link counters). Read with `modules/sessions/reader.read_session` |
| Slide deck (public) | Google Slides `14h7OmAPOhiCPUMqr6-0BHpetylHTAoG3r0EEhL9Jwy4` | Export `/export/pptx` and take images from `ppt/media` |
| Wearable CAD | `assets-src/trinkets/raw/imu.glb` (from `IMU_Jump_Device.step`) | One node per part; render with `scripts/renders/render_part.py` |

## Verified facts the remaining items would use

- **BLE link:** MTU 247, 7.5-15 ms connection interval, 4 s supervision timeout. 10 samples per packet = 217 bytes
  (`seq:u16, t0_us:u32, n:u8` + 21 bytes per sample), 40 packets/s, ~8.4 kB/s. A packet that doesn't fit is dropped and
  counted, never truncated. Status every 1 s: packets sent / dropped, samples missed, bus errors, die temperature, bias.
- **Measured link health** (11 sessions, firmware `dd554b9e`, 2026-11-29 to 12-04, counters since power-on): 0-3 packets
  dropped per power-on; longest run 254,606 packets (~106 min) with 0 dropped; ~0.15% samples missed on the device
  side in every run (cause unknown).
- **Firmware:** accel ±24 g at 400 Hz, gyro ±2000 °/s at 1 kHz; BMI088 config verified by read-back; on-device Mahony
  orientation, quaternion with every sample; native unit tests per lib + golden-byte protocol tests (firmware and host).
- **IMU-to-video sync:** 20 ms IMU offset from a tap test (`imu_offset_s` in `meta.json`).
- **Rig:** FOC loop ~43 kHz, PWM 25 kHz. Tracking verified: pan at 200 °/s ≤0.35° error, tilt at 120-200 °/s ≤0.47°
  (camera mounted). USB serial to the laptop: CRC-16 frames, watchdogs, fault codes.

---

## Not built

### Wearable CAD (deferred by Ansh, 2026-12-10)
- Would mirror the rig CAD section (03): an exploded Cycles render of the wearable from its CAD, numbered callouts,
  part list with specs on each part.
- **Before showing it:** the wearable CAD has an ST VL53L1X part on the PCB that isn't on the schematic. Ask whether to
  hide it.
- STEP 0 questions:
  - [ ] Render it from the CAD, or does Ansh have an exploded render?
  - [ ] Which parts to label?
  - [ ] Enclosure material, print process, how it clips to the waistband, how it's sealed?
  - [ ] Any drop / dive / sweat testing to list?

### Firmware + wireless link (skipped by Ansh, 2026-12-11)
- Firmware pipeline diagram (I2C → BMI088 driver → on-device orientation → packetizer → BLE), the 217-byte packet
  drawn to scale, the design choices (drop never truncate, sequence numbers, per-packet timestamps, health counters),
  measured delivery, unit + golden-byte tests. Facts above.
- STEP 0 questions:
  - [ ] BLE dropouts / disconnects that were fixed, and what fixed them?
  - [ ] The ~0.15% device-side sample misses: leave off, or show as a known issue?
  - [ ] Include the rig's USB serial protocol, or keep it wearable-only?

### Demonstration (not built)
- The rig actually tracking an athlete, the one thing the page doesn't show yet (the jump section shows a rig-filmed
  jump, not the tracking itself). E.g. a short loop of the rig keeping the athlete in frame, optionally with the pan /
  tilt angles (`arm.csv`) underneath. Note: session videos have uneven frame rates; re-time clips from the frame
  times as `scripts/media/jump_assets.py` does.
- STEP 0 questions:
  - [ ] Plain clip or clip + synced data?
  - [ ] Which session (OK to show, no bystanders)? The latest session (20261204-112913) has a broken video.
  - [ ] Clip length?
