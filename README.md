# Arnology Dub Mixer

**Turn your iPad or iPhone into a touch mixer for Ableton Live, built for live dubbing.**

A browser-based controller built with [Open Stage Control](https://openstagecontrol.ammd.net) and [AbletonOSC](https://github.com/ideoforms/AbletonOSC). Nothing to install on the tablet: open a URL and play. A low-cost DIY alternative to touchscreen controllers.

Made by **Arne Bollinger / [Arnology](https://arnology.me)**, producer, DJ and teacher from Germany.

## Features

- **Mixer**: 16 channels with track names and colors from Live, sends A/B/C upfront, volume, mute / solo / arm, group folding on the device, dimming of muted channels, two-way feedback
- **Clips**: launch, record and overdub per track by tapping; double tap to delete, long press to undo
- **Transport**: play, stop, record, loop, metronome, jog wheel, tempo and tap tempo
- **Pads & macros**: 8 MIDI pads and 12 macro knobs for the selected track's first rack
- **Audio interface**: output faders for RME TotalMix (Fireface UC)
- Two layouts: **iPad** and **phone (landscape)**

## Quick start

1. Install [AbletonOSC](https://github.com/ideoforms/AbletonOSC). Rename the folder to `AbletonOSC` and put it in `~/Music/Ableton/User Library/Remote Scripts/`. Restart Live and select **AbletonOSC** as a control surface (Input/Output: None).
2. Start [Open Stage Control](https://openstagecontrol.ammd.net/download/) with:
   - `send` = `127.0.0.1:11000`
   - `osc-port` = `11001`
   - `midi` = `ableton:virtual totalmix:virtual`
   - `custom-module` = `module/ableton-feedback.js`
   - `load` = `sessions/ableton-ipad.json` or `sessions/ableton-handy.json`
3. On your iPad or phone, open `http://<your-computer-ip>:8080` and add it to the home screen.

Questions or setup help: [arnology.me](https://arnology.me)

## Need help setting it up?

I set up touch controllers, Ableton rigs and DJ setups, and I teach production and DJing. **[arnology.me](https://arnology.me)**

## License & credits

GPLv3 with an additional attribution term: forks and copies must keep
**"Original by Arne Bollinger / Arnology (arnology.me)"** in their README and UI. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

Icons: [Bootstrap Icons](https://icons.getbootstrap.com) (MIT).
