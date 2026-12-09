# Changelog

## Unreleased

- Device-neutral naming: layouts are now `sessions/ableton-tablet.json` and `sessions/ableton-phone.json` (were `ableton-ipad.json` / `ableton-handy.json`), generators `gen_tablet.py` / `gen_phone.py`
- README: screenshots and download link

## v1.0.0 – 2026-12-09

First release.

- Mixer: 16 strips, sends, volume, mute/solo/arm with two-way feedback; no echo loops on fast taps or with several devices
- Group folding synced with Live; following tracks fill the freed strips (mixer and clips)
- Optional mixer level meters (smoothed momentary level)
- Clips: launch/record/overdub, delete, undo; recording clips red; rec marker only on armed tracks
- Scene column: launch/stop toggle, scene record (Session Record), stop all
- Macros for the selected track or return A/B/C (needs the included AbletonOSC patch)
- Fireface tab via TotalMix FX OSC: initialized faders, mute, level meters
- Phone layout: record-arm row
- Performance: no full repaints on the set-change check, skipped duplicate widget edits, faster loading
- Sends and fader values initialized from the open Live set

