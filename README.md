# Arnology Dub Mixer

**Turn your tablet or phone into a touch mixer for Ableton Live, built for live dubbing.**

![Mixer on a tablet](docs/screenshots/dub-mixer-tablet-mixer.jpg)

A browser-based controller built with [Open Stage Control](https://openstagecontrol.ammd.net) and [AbletonOSC](https://github.com/ideoforms/AbletonOSC). Nothing to install on the tablet: open a URL and play. A low-cost DIY alternative to touchscreen controllers.

Made by **Arne Bollinger / [Arnology](https://arnology.me)**, producer, DJ and teacher from Germany.

## Features

- **Mixer**: 16 strips with track names and colors from Live, sends A/B/C upfront, volume, mute / solo / arm, dimming of muted and non-soloed channels, two-way feedback
- **Groups**: double tap a group name to fold it, synced with Live; the following tracks move up to fill the screen (works for sets with up to 64 tracks)
- **Level meters**: optional meters on the mixer faders (switch "Meter"; turn off on older tablets)
- **Clips**: launch, record and overdub per track by tapping; double tap to delete, long press to undo; recording clips turn red
- **Scenes**: launch/stop scenes, record a whole scene into all armed tracks (Session Record), stop all
- **Transport**: play, stop, record, loop, metronome, jog wheel, tempo and tap tempo
- **Pads & macros**: 8 MIDI pads and 12 macro knobs for the first rack of the selected track, or of **return track A/B/C** (e.g. your dub delay)
- **Audio interface (RME TotalMix FX)**: output faders that start from TotalMix's real positions (no volume jumps), mute, level meters
- Two layouts: **tablet** and **phone (landscape)**, usable at the same time

## Screenshots

| Tablet: clips | Tablet: RME TotalMix |
|---|---|
| ![Clip grid on a tablet](docs/screenshots/dub-mixer-tablet-clips.jpg) | ![RME TotalMix page on a tablet](docs/screenshots/dub-mixer-tablet-fireface.jpg) |

| Phone: mixer | Phone: clips |
|---|---|
| ![Mixer on a phone](docs/screenshots/dub-mixer-phone-mixer.jpg) | ![Clip grid on a phone](docs/screenshots/dub-mixer-phone-clips.jpg) |
| **Phone: transport & pads** | **Phone: macros** |
| ![Transport, tempo and pads on a phone](docs/screenshots/dub-mixer-phone-transport.jpg) | ![Macro knobs on a phone](docs/screenshots/dub-mixer-phone-macros.jpg) |

## Quick start

1. **AbletonOSC**: install [AbletonOSC](https://github.com/ideoforms/AbletonOSC). Rename the folder to `AbletonOSC` and put it in `~/Music/Ableton/User Library/Remote Scripts/`. Restart Live and select **AbletonOSC** as a control surface (Input/Output: None).
2. **Open Stage Control**: start [Open Stage Control](https://openstagecontrol.ammd.net/download/) with
   - `send` = `127.0.0.1:11000`
   - `osc-port` = `11001`
   - `midi` = `ableton:virtual` (for the pads)

   The pads send notes C1–G1 on **MIDI channel 8** by default. Change it on the device with **Pad ch**, or set the default with `PAD_CH` at the top of `module/ableton-feedback.js`. In Live, set the receiving track's MIDI input to the port `ableton` and that channel (or "All Channels").
   - `custom-module` = `module/ableton-feedback.js`
   - `load` = `sessions/ableton-tablet.json` or `sessions/ableton-phone.json`
3. **Device**: on your tablet or phone, open `http://<your-computer-ip>:8080` and add it to the home screen.

### Optional: return tracks on the macros page

Stock AbletonOSC only reaches normal tracks. To control the rack on return A/B/C (e.g. a delay rack with mapped macros), apply the small patch in [`abletonosc-patch/`](abletonosc-patch/) to your AbletonOSC folder and **restart Live completely**:

```bash
cd ~/Music/Ableton/User\ Library/Remote\ Scripts/AbletonOSC
patch -p1 < /path/to/repo/abletonosc-patch/abletonosc-arnology.patch
```

The patch also sets AbletonOSC's log level to `error` (by default it logs every message, which makes its log file grow to hundreds of MB).

### Optional: RME TotalMix FX (Fireface tab)

In TotalMix FX → Options → Settings → **OSC**: enable a remote slot ("In Use"), **Port incoming `7001`**, **Port outgoing `11001`**, IP `127.0.0.1`, **Send Level Data** on, **Peak Hold** off. The tab is set up for a Fireface UC (Main 1/2, Phones 7/8, Out 3/4, Out 5/6); other interfaces need the channel order `TMN` in the module adjusted.

## Download

Get the ready-to-use pack with a quick-start guide on [Gumroad](https://arnology.gumroad.com/l/dub-mixer) (free, pay what you want), or download the [latest release](../../releases/latest) here on GitHub.

## Tips

### Older devices

On older iPads (e.g. iPad mini 2) turn the mixer level meters off ("Meter" button) if the controller feels sluggish and consider a usb connection, see below.

### Stable connection over USB (iPad / iPhone)

Wi-Fi reception might add latency and signal dropouts make the controller freeze. A cable connection is much more reliable:

1. Connect the iPad to the Mac with a cable (e.g. Internet Sharing over USB, or a USB/Lightning Ethernet adapter).
2. **Turn Wi-Fi off on the iPad**, otherwise it keeps talking to the Mac over Wi-Fi.
3. Open the controller via the Mac's address **on the cable connection**, not its Wi-Fi address: see System Settings → Network on the Mac (with Internet Sharing usually `http://192.168.2.1:8080`).

Also set Auto-Lock to "Never" and turn off Low Power Mode on the device.

## Need help setting it up?

I set up touch controllers, Ableton rigs and DJ setups, and I teach production and DJing. **[arnology.me](https://arnology.me)**

## License & credits

GPLv3 with an additional attribution term: forks and copies must keep
**"Original by Arne Bollinger / Arnology (arnology.me)"** in their README and UI. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

Icons: [Bootstrap Icons](https://icons.getbootstrap.com) (MIT). The AbletonOSC patch modifies [AbletonOSC](https://github.com/ideoforms/AbletonOSC) (MIT, © Daniel John Jones and contributors).
