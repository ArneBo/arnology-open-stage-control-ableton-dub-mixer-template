// Arnology Dub Mixer – touch controller for Ableton Live (tablets & phones)
// Copyright (C) 2026 Arne Bollinger / Arnology (https://arnology.me)
// Licensed under the GNU GPL v3 with an additional attribution term
// (GPLv3 section 7b). See LICENSE and NOTICE.

// Custom module for Open Stage Control + AbletonOSC
// names, colors, volume, sends, mute, solo -> phone layout
var H = '127.0.0.1', P = 11000
// MIDI channel of the 8 pads (notes C1-G1 = 36-43) after a server start; changeable on the device.
// The pads send straight to the MIDI port and take the channel from the selector (padch_m); we only keep all devices in sync.
var PAD_CH = 8
var PLAYCSS = ":host{position:relative} :host::after{content:\"\";position:absolute;top:0;left:0;right:0;bottom:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%23ffffff%22%20class%3D%22bi%20bi-play-fill%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20d%3D%22m11.596%208.697-6.363%203.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01%201.233-.696l6.363%203.692a.802.802%200%200%201%200%201.393%22/%3E%0A%3C/svg%3E\") center/auto 45% no-repeat;pointer-events:none}"
var PLAYCSS_ON = ":host{position:relative} :host::after{content:\"\";position:absolute;top:0;left:0;right:0;bottom:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%238FA82A%22%20class%3D%22bi%20bi-play-fill%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20d%3D%22m11.596%208.697-6.363%203.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01%201.233-.696l6.363%203.692a.802.802%200%200%201%200%201.393%22/%3E%0A%3C/svg%3E\") center/auto 45% no-repeat;pointer-events:none}"
var tempoTouch = 0
var CICON = {"play": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%238FA82A%22%20class%3D%22bi%20bi-play-fill%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20d%3D%22m11.596%208.697-6.363%203.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01%201.233-.696l6.363%203.692a.802.802%200%200%201%200%201.393%22/%3E%0A%3C/svg%3E", "rec": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%23A8101B%22%20class%3D%22bi%20bi-record-fill%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M8%2013A5%205%200%201%200%208%203a5%205%200%200%200%200%2010%22/%3E%0A%3C/svg%3E", "fired": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%23D69000%22%20class%3D%22bi%20bi-play%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20d%3D%22M10.804%208%205%204.633v6.734zm.792-.696a.802.802%200%200%201%200%201.392l-6.363%203.692C4.713%2012.69%204%2012.345%204%2011.692V4.308c0-.653.713-.998%201.233-.696z%22/%3E%0A%3C/svg%3E"}
var ROWS = 8, coff = 0, nscenes = 0, sessionRec = false, pollN = 0
var painted = {}, cells = {}, playing = {}, fired = {}, taps = {}
var pendingOD = null
var metro = null, localSet = {}, lastName = {}
var watchQuiet = false, devCount = {}
var fb = {}, watching = false, watchN = 0, rawTracks = -1
// Forget what was sent: needed when a device (re)connects, because it starts from the plain session file.
function resetSent() {
    lastEdit = {}; painted = {}; mixMap = []; clipMap = []
    // forget known send/macro values so the next poll pushes them to the (re)loaded page
    for (var fk in fb) if (fk[0] === 's' || fk[0] === 'm') delete fb[fk]
    for (var k in cells) delete cells[k]._r
    dimmed = {}
}
function fullRefresh() {
    resetSent()
    names = {}; colors = {}   // force names and colors to be redrawn after a rename / new set
    for (var k in cells) delete cells[k]
    fb = {}; dimmed = {}; playing = {}; fired = {}; folded = {}
    send(H, P, '/live/song/get/num_return_tracks'); send(H, P, '/live/song/get/num_tracks')
}
function watch() {
    watchQuiet = true; setTimeout(function(){ watchQuiet = false }, 1500)
    watching = true; send(H, P, '/live/song/get/num_tracks')
    for (var i = 0; i < ntracks; i++) { ask('/live/track/get/name', i); if (foldable[i]) ask('/live/track/get/fold_state', i) }   // AbletonOSC can't listen to fold_state
}
function fbKey(addr, args) { return addr + ' ' + args.map(function(a){ return a.value }).slice(0, -1).join(' ') }
var muted = {}, soloed = {}, dimmed = {}, armed = {}, vols = {}
var tempo = 120
var names = {}, colors = {}, ntracks = 0, poll = null
var nreturns = 0, selected = -1, macroTouch = 0
var foldable = {}, grouped = {}, folded = {}
// Slots: the 16 mixer strips and 15 clip columns show the VISIBLE tracks (children of folded
// groups skipped). mixMap[slot] = track index, mixOf[track] = slot (or undefined).
var MS = 16, CS = 15, MAXT = 64
var mixMap = [], clipMap = [], mixOf = {}, clipOf = {}
function M(slot) { var t = mixMap[slot]; return t === undefined ? -1 : t }
function C(slot) { var t = clipMap[slot]; return t === undefined ? -1 : t }


// Every /EDIT rebuilds a widget on the iPad, so never send the same edit twice.
var lastEdit = {}
function editM(id, props, opts) {
    if (lastEdit[id] === props) return
    lastEdit[id] = props
    receive('/EDIT/MERGE', id, props, opts)
}
function ask(addr, i, j) {
    var a = [H, P, addr, {type: 'i', value: i}]
    if (j !== undefined) a.push({type: 'i', value: j})
    send.apply(null, a)
}
function style(hex) {
    var r = parseInt(hex.substr(1,2),16), g = parseInt(hex.substr(3,2),16), b = parseInt(hex.substr(5,2),16)
    var txt = (0.299*r + 0.587*g + 0.114*b) > 140 ? '#000000' : '#ffffff'
    return ':host{background:' + hex + ' !important;color:' + txt + ' !important;font-size:9px;font-weight:bold;} :host *{background:transparent !important;color:' + txt + ' !important}'
}
var updT = {}, updFull = {}
function update(i, onlyName) {
    if (!onlyName) updFull[i] = true
    if (updT[i]) return
    updT[i] = setTimeout(function(){ var full = updFull[i]; updT[i] = null; updFull[i] = false; doUpdate(i, !full) }, 40)
}
function doUpdate(i, onlyName) {
    var props = {}
    if (names[i] !== undefined) props.label = (foldable[i] ? (folded[i] ? '\u25B8 ' : '\u25BE ') : '') + names[i]
    if (colors[i]) props.css = style(colors[i]) + (dimmed[i] ? ' :host{opacity:0.3}' : '')
    var ms = mixOf[i], cs = clipOf[i]
    if (ms !== undefined) editM('name_' + ms + '_m', JSON.stringify(props), JSON.stringify({noWarning: true}))
    if (onlyName) return
    var sp = {}
    if (names[i] !== undefined) sp.label = names[i]
    if (colors[i]) sp.css = style(colors[i]) + (i === selected ? ' :host{outline:3px solid #ffffff;outline-offset:-3px}' : ' :host{opacity:0.6}')
    if (ms !== undefined) editM('sel_' + ms + '_m', JSON.stringify(sp), JSON.stringify({noWarning: true}))
    var hp = {}
    if (names[i] !== undefined) hp.label = (foldable[i] ? (folded[i] ? '\u25B8 ' : '\u25BE ') : '') + names[i]
    if (colors[i]) hp.css = style(colors[i])
    if (cs !== undefined) editM('chead_' + cs + '_m', JSON.stringify(hp), JSON.stringify({noWarning: true}))
}
function parent(j) {
    if (!grouped[j]) return -1
    for (var k = j - 1; k >= 0; k--) if (foldable[k]) return k
    return -1
}
function hidden(j) {
    for (var p = parent(j); p >= 0; p = parent(p)) if (folded[p]) return true
    return false
}
// Fold a group here AND in Ableton (Live's fold_state), so both always match
function setFold(t, f) {
    folded[t] = f; update(t); layout()
    send(H, P, '/live/track/set/fold_state', {type: 'i', value: t}, {type: 'i', value: f ? 1 : 0})
}
function renderRetSel() {
    for (var k = 0; k < 3; k++) editM('selret_' + k + '_m', JSON.stringify({css: ':host{font-size:10px;font-weight:bold;border-left:2px solid #D69000}' +
        (k >= nreturns ? ' :host{opacity:0.25}' : selected === rawTracks + k ? ' :host{outline:3px solid #ffffff;outline-offset:-3px;background:#D69000 !important;color:#000 !important}' : '')}), JSON.stringify({noWarning: true}))
}
// ---------- TotalMix FX (Fireface tab) over OSC ----------
// TotalMix listens on 7001 and must send to OUR port 11001 (TotalMix: Options > Settings > OSC, Port outgoing).
// It works in rows/banks: after /1/busOutput, /1/volumeN, /1/mute/1/N ... address output channel N of the bank.
// Fireface tab strip i -> bank channel N (Main 1/2, Phones 7/8, Out 3/4, Out 5/6)
var TMH = '127.0.0.1', TMP = 7001, TMN = [1, 4, 2, 3]
var tmLev = {}, tmLevSent = {}, tmSeen = 0, tmNamesLogged = {}
function tmSend(addr, v) { send(TMH, TMP, addr, {type: 'f', value: v}) }
function tmInit() { tmSend('/1/busOutput', 1) }   // TotalMix answers with all values of the output row
function tmStrip(n) { return TMN.indexOf(n) }
function tmFlushLevels() {   // meters: at most 10 updates/s, only when they changed visibly
    for (var i = 0; i < TMN.length; i++) {
        var l = tmLev[i] || 0
        if (tmLevSent[i] === undefined || Math.abs(tmLevSent[i] - l) > 0.01) { tmLevSent[i] = l; receive('/SET', 'fflev_' + i, l) }
    }
}
function tmIn(a, v) {   // returns true if the message came from TotalMix
    if (a.slice(0, 3) !== '/1/') return false
    if (!tmSeen) console.log('[TotalMix] connected, first message: ' + a + ' ' + JSON.stringify(v))
    tmSeen = Date.now()
    var m
    if ((m = /^\/1\/volume(\d+)$/.exec(a))) {
        var i = tmStrip(+m[1]); if (i < 0) return true
        receive('/tm/vol', {type: 'i', value: i}, {type: 'f', value: v[0]})
        editM('ff_' + i, JSON.stringify({interaction: true}), JSON.stringify({noWarning: true}))   // real value known: unlock
    } else if ((m = /^\/1\/volume(\d+)Val$/.exec(a))) {
        var i2 = tmStrip(+m[1]); if (i2 >= 0) receive('/SET', 'ffval_' + i2, String(v[0]))
    } else if ((m = /^\/1\/(mute|solo)\/1\/(\d+)$/.exec(a))) {
        var i3 = tmStrip(+m[2]); if (i3 >= 0) receive('/tm/' + m[1], {type: 'i', value: i3}, {type: 'i', value: v[0] ? 1 : 0})
    } else if ((m = /^\/1\/level(\d+)(Left|Right)$/.exec(a))) {
        var i4 = tmStrip(+m[1]); if (i4 < 0) return true
        var k = i4 + m[2]; tmLev[k] = v[0]; tmLev[i4] = Math.max(tmLev[i4 + 'Left'] || 0, tmLev[i4 + 'Right'] || 0)
    } else if (/name|label/i.test(a) && !tmNamesLogged[a + v[0]]) {
        tmNamesLogged[a + v[0]] = 1; console.log('[TotalMix] ' + a + ' = ' + v[0])   // to check the channel order
    }
    return true
}
// ---------- mixer level meters (switchable: costly on old iPads) ----------
var VOLCSS = ''   // volume fader opaque; the meter is drawn on top of it
var mL = {}, mR = {}
var metersOn = false, mLev = {}, mLevSent = {}, mListen = {}
function meterListen() {   // listen exactly to the tracks shown in the mixer
    var want = {}
    if (metersOn) mixMap.forEach(function(t){ want[t] = true })
    // output_meter_level is Live's HELD PEAK; left/right are the smoothed momentary levels
    for (var t in mListen) if (!want[t]) { ask('/live/track/stop_listen/output_meter_left', +t); ask('/live/track/stop_listen/output_meter_right', +t); delete mListen[t] }
    for (var t2 in want) if (!mListen[t2]) { ask('/live/track/start_listen/output_meter_left', +t2); ask('/live/track/start_listen/output_meter_right', +t2); mListen[t2] = true }
}
function meterFlush() {
    for (var sl = 0; sl < mixMap.length; sl++) {
        var l = metersOn ? (mLev[mixMap[sl]] || 0) : 0
        if (mLevSent[sl] === undefined || Math.abs(mLevSent[sl] - l) > 0.015) { mLevSent[sl] = l; receive('/SET', 'mlev_' + sl + '_m', l) }
    }
}
function layout() {
    var vis = []
    for (var t = 0; t < ntracks; t++) if (!hidden(t)) vis.push(t)
    var oldMix = mixMap, oldClip = clipMap
    mixMap = vis.slice(0, MS); clipMap = vis.slice(0, CS)
    mixOf = {}; clipOf = {}
    mixMap.forEach(function(t, sl){ mixOf[t] = sl }); clipMap.forEach(function(t, sl){ clipOf[t] = sl })
    for (var sl = 0; sl < MS; sl++) {
        editM('dstrip_' + sl, JSON.stringify({visible: sl < mixMap.length}), JSON.stringify({noWarning: true}))
        if (mixMap[sl] !== undefined && mixMap[sl] !== oldMix[sl]) paintStrip(sl)
    }
    for (var sc = 0; sc < CS; sc++) {
        editM('ccol_' + sc, JSON.stringify({visible: sc < clipMap.length}), JSON.stringify({noWarning: true}))
        if (clipMap[sc] !== undefined && clipMap[sc] !== oldClip[sc]) paintClipCol(sc)
    }
    meterListen(); mLevSent = {}
}
// a mixer slot now shows another track: point its controls at that track and show its values
// Like editM, but skips the edit if the widget still has its session-file default (saves rebuilds on load)
function editDef(id, props, isDefault) {
    if (isDefault && lastEdit[id] === undefined) return
    editM(id, props, JSON.stringify({noWarning: true}))
}
function paintStrip(sl) {
    var t = mixMap[sl], op = dimmed[t] ? ' :host{opacity:0.3}' : '', home = t === sl && !op
    editDef('vol_' + sl + '_m', JSON.stringify({preArgs: [t], css: op || VOLCSS}), home)
    ;['mute', 'solo', 'arm'].forEach(function(k){ editDef(k + '_' + sl + '_m', JSON.stringify({preArgs: [t]}), t === sl) })
    ;['A', 'B', 'C'].forEach(function(l){ editDef('send_' + sl + '_' + l + '_m', JSON.stringify({css: op}), !op) })
    if (vols[t] !== undefined) receive('/live/track/set/volume', {type: 'i', value: t}, {type: 'f', value: vols[t]})
    fbSet('mute', t, muted[t]); fbSet('solo', t, soloed[t]); fbSet('arm', t, armed[t])
    for (var sn = 0; sn < 3; sn++) if (fb['s' + t + '_' + sn] !== undefined) receive('/SET', 'send_' + sl + '_' + 'ABC'[sn] + '_m', fb['s' + t + '_' + sn])
    update(t)
}
function paintClipCol(sc) {
    var t = clipMap[sc]
    for (var r = 0; r < ROWS; r++) renderCell(t, r)
    update(t)
    ask('/live/track/get/clips/name', t); ask('/live/track/get/clips/color', t)
}
function songListen() {
    ['is_playing', 'tempo', 'metronome'].forEach(function(p){ send(H, P, '/live/song/get/' + p); send(H, P, '/live/song/start_listen/' + p) })
}
// Feedback for mute/solo/arm goes to the buttons' own OSC address (like the volume faders).
// The buttons update without sending the value back, so there are no echo loops.
function fbSet(kind, t, val) {
    receive('/live/track/set/' + kind, {type: 'i', value: t}, {type: 'i', value: val ? 1 : 0})
}
function stale(kind, t, val) {
    var l = localSet[kind + t]
    return !!(l && Date.now() - l.at < 1000 && l.v !== !!val)
}
function soloHeard(j) {
    if (soloed[j]) return true
    for (var p = parent(j); p >= 0; p = parent(p)) if (soloed[p]) return true
    for (var k = j + 1; k < ntracks; k++) {
        var q = k, inside = false
        for (var p2 = parent(q); p2 >= 0; p2 = parent(p2)) if (p2 === j) { inside = true; break }
        if (!inside) { if (!grouped[k]) break; continue }
        if (soloed[k]) return true
    }
    return false
}
function dim() {
    var anySolo = false
    for (var k in soloed) if (soloed[k]) anySolo = true
    for (var j = 0; j < ntracks; j++) {
        var mu = muted[j]
        for (var pm = parent(j); pm >= 0 && !mu; pm = parent(pm)) if (muted[pm]) mu = true
        var d = !!(mu || (anySolo && !soloHeard(j)))
        if (d === !!dimmed[j]) continue
        dimmed[j] = d
        var op = d ? ' :host{opacity:0.3}' : ''
        update(j, true)
        var sl = mixOf[j]
        if (sl === undefined) continue
        var base = {}
        base['send_' + sl + '_A_m'] = ''; base['send_' + sl + '_B_m'] = ''; base['send_' + sl + '_C_m'] = ''
        for (var id in base) editM(id, JSON.stringify({css: base[id] + op}), JSON.stringify({noWarning: true}))
        editM('vol_' + sl + '_m', JSON.stringify({preArgs: [j], css: op || VOLCSS}), JSON.stringify({noWarning: true}))
        for (var sn = 0; sn < 3; sn++) if (fb['s' + j + '_' + sn] !== undefined) receive('/SET', 'send_' + sl + '_' + 'ABC'[sn] + '_m', fb['s' + j + '_' + sn])
        if (vols[j] !== undefined) receive('/live/track/set/volume', {type: 'i', value: j}, {type: 'f', value: vols[j]})
    }
}
// Scene column: ▶ while a scene is stopped, ■ while any track plays a clip of that scene
var SCSS = {play: ":host{position:relative} :host::after{content:\"\";position:absolute;top:0;left:0;right:0;bottom:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%23ffffff%22%20class%3D%22bi%20bi-play-fill%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20d%3D%22m11.596%208.697-6.363%203.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01%201.233-.696l6.363%203.692a.802.802%200%200%201%200%201.393%22/%3E%0A%3C/svg%3E\") center/auto 45% no-repeat;pointer-events:none} :host{background-color:rgba(143,168,42,0.25) !important}", stop: ":host{position:relative} :host::after{content:\"\";position:absolute;top:0;left:0;right:0;bottom:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20%20fill%3D%22%23ffffff%22%20class%3D%22bi%20bi-stop-fill%22%20viewBox%3D%220%200%2016%2016%22%3E%0A%20%20%3Cpath%20d%3D%22M5%203.5h6A1.5%201.5%200%200%201%2012.5%205v6a1.5%201.5%200%200%201-1.5%201.5H5A1.5%201.5%200%200%201%203.5%2011V5A1.5%201.5%200%200%201%205%203.5%22/%3E%0A%3C/svg%3E\") center/auto 45% no-repeat;pointer-events:none} :host{background-color:rgba(143,168,42,0.6) !important}"}
function scenePlaying(sc) { for (var t in playing) if (playing[t] === sc) return true; return false }
function renderScenes() {
    for (var r = 0; r < ROWS; r++) editM('sfire_' + r + '_m', JSON.stringify({css: scenePlaying(r + coff) ? SCSS.stop : SCSS.play}), JSON.stringify({noWarning: true}))
}
function cellKey(t, r) { return t + '_' + r }
function renderCell(t, r) {
    if (r < 0 || r >= ROWS) return
    // a group slot shows what its member tracks do in this row: redraw the parents too (also when hidden)
    for (var gp = parent(t); gp >= 0; gp = parent(gp)) if (clipOf[gp] !== undefined) renderCell(gp, r)
    var col = clipOf[t]
    if (col === undefined) return   // track not shown in the clip grid
    var s = r + coff, c = cells[cellKey(t, s)] || {}
    var css = ':host{font-size:9px}'
    var isPlay = playing[t] === s, isFired = fired[t] === s
    var recNow = isPlay && !!recClip[t]   // Live says this clip is recording right now (is_recording)
    if (foldable[t]) {   // group slot: built from the members (Live's group slot itself is empty)
        var mem = groupMembers(t)
        c.has = mem.some(function(k){ return (cells[cellKey(k, s)] || {}).has })
        c.color = colors[t]; c.name = ''
        isPlay = mem.some(function(k){ return playing[k] === s })
        recNow = mem.some(function(k){ return playing[k] === s && recClip[k] })
        isFired = !isPlay && mem.some(function(k){ return fired[k] === s })
    }
    var bg = recNow ? '#A8101B' : (c.has ? (c.color || '#555555') : '#111111')
    var fg = recNow ? '#ffffff' : (c.has ? txtColor(bg) : '#888')
    css += ' :host{background:' + bg + ' !important;color:' + fg + ' !important} :host *{background:transparent !important;color:' + fg + ' !important}'
    var ic = null
    if (isPlay) { ic = recNow ? CICON.rec : CICON.play; css += ' :host{outline:3px solid ' + (recNow ? '#ffffff' : '#8FA82A') + ';outline-offset:-3px}' }  // only armed tracks record
    else if (isFired) { ic = CICON.fired; css += ' :host{outline:2px dashed #D69000;outline-offset:-2px}' }
    if (ic) css += ' :host{position:relative} :host::after{content:"";position:absolute;top:0;left:0;right:0;bottom:0;background:url("' + ic + '") center/auto 45% no-repeat;filter:drop-shadow(0 0 3px #000);pointer-events:none}'
    var label = c.has ? (c.name || '') : (s < nscenes ? '' : '')
    var key = css + '|' + label
    if (c._r === key + coff + '@' + col) return
    c._r = key + coff + '@' + col; cells[cellKey(t, s)] = c
    var wid = 'clip_' + col + '_' + r + '_m'
    if (!c.has && !ic && !recNow && !painted[wid]) return
    painted[wid] = !!(c.has || ic)
    editM(wid, JSON.stringify({css: css, label: label}), JSON.stringify({noWarning: true}))
}
function renderAll() {
    // an empty slot must also be cleared when another track moved away from it
    for (var sc = 0; sc < CS; sc++) if (clipMap[sc] !== undefined) for (var r = 0; r < ROWS; r++) renderCell(clipMap[sc], r)
}
function txtColor(hex) {
    var r = parseInt(hex.substr(1,2),16), g = parseInt(hex.substr(3,2),16), b = parseInt(hex.substr(5,2),16)
    return (0.299*r + 0.587*g + 0.114*b) > 140 ? '#000000' : '#ffffff'
}
function clipTracks() {   // tracks whose clips we need: the visible ones plus the members of visible groups
    var list = [], seen = {}
    clipMap.forEach(function(t){
        if (!seen[t]) { seen[t] = 1; list.push(t) }
        if (foldable[t]) groupMembers(t).forEach(function(m){ if (!seen[m]) { seen[m] = 1; list.push(m) } })
    })
    return list
}
function pollClips() {
    clipTracks().forEach(function(t, k){ (function(t){
        setTimeout(function(){
            ask('/live/track/get/clips/name', t)
            ask('/live/track/get/clips/color', t)
        }, k * 30)
    })(t) })
}
function refreshTrack(t) {
    [250, 1200].forEach(function(d){ setTimeout(function(){ ask('/live/track/get/clips/name', t); ask('/live/track/get/clips/color', t) }, d) })
}
function refreshAll() { for (var t = 0; t < ntracks; t++) refreshTrack(t) }
// ---- which clips really record: Live turns Session Record on by itself when recording into an empty
// slot, so "session record + armed" is not enough. Ask is_recording for the playing clips of armed tracks.
var recClip = {}
function pollRecording() {
    for (var t in playing) {
        var sl = playing[t]
        if (sl >= 0 && (armed[t] || recClip[t])) send(H, P, '/live/clip/get/is_recording', {type: 'i', value: +t}, {type: 'i', value: sl})
        else if (recClip[t]) { recClip[t] = false; renderCell(+t, sl - coff) }
    }
}
// ---- overdub ONE clip: Live overdubs on every armed track, so arm only this track while overdubbing and
// put the user's own arming back afterwards
var odSaved = null
function odStart(t) {
    if (!odSaved) { odSaved = {}; for (var k in armed) odSaved[k] = !!armed[k] }
    for (var k2 in armed) if (armed[k2] && +k2 !== t) send(H, P, '/live/track/set/arm', {type: 'i', value: +k2}, {type: 'i', value: 0})
    if (!armed[t]) send(H, P, '/live/track/set/arm', {type: 'i', value: t}, {type: 'i', value: 1})
    send(H, P, '/live/song/set/session_record', {type: 'i', value: 1})
}
function odRestore() {
    if (!odSaved) return
    var sv = odSaved; odSaved = null
    for (var k in sv) if (!!armed[k] !== sv[k]) send(H, P, '/live/track/set/arm', {type: 'i', value: +k}, {type: 'i', value: sv[k] ? 1 : 0})
}
// ---- tap on a GROUP track's slot: Live treats a group slot without clips as "stop", so fire the
// members ourselves: armed members record (empty slot) or play; unarmed members play if they have a clip
var groupFire = {}
function groupMembers(g) {
    var m = []
    for (var k = g + 1; k < ntracks; k++) {
        var inside = false
        for (var p = parent(k); p >= 0; p = parent(p)) if (p === g) { inside = true; break }
        if (!inside) { if (!grouped[k]) break; continue }
        if (!foldable[k]) m.push(k)   // nested groups: their members are reached through the loop as well
    }
    return m
}
function groupAction(g, s) {
    var mem = groupMembers(g)
    // members recording in this row: second tap ends the recording (clip keeps playing), nothing else
    var rec = mem.filter(function(k){ return playing[k] === s && recClip[k] })
    if (rec.length) {
        rec.forEach(function(k){ send(H, P, '/live/clip/fire', {type: 'i', value: k}, {type: 'i', value: s}) })
        return
    }
    mem.forEach(function(k){
        if (armed[k]) send(H, P, '/live/clip_slot/fire', {type: 'i', value: k}, {type: 'i', value: s})
        else { groupFire[k + '_' + s] = Date.now(); send(H, P, '/live/clip_slot/get/has_clip', {type: 'i', value: k}, {type: 'i', value: s}) }
    })
    refreshTrack(g)
}
function clipAction(t, s) {
    if (foldable[t]) { groupAction(t, s); return }
    var c = cells[cellKey(t, s)] || {}
    var T = {type: 'i', value: t}, S = {type: 'i', value: s}
    if (!c.has) {
        if (sessionRec) send(H, P, '/live/song/set/session_record', {type: 'i', value: 0})
        send(H, P, '/live/clip_slot/fire', T, S)   // records only if the track is armed: arming is left to the user
        refreshTrack(t)
    } else if (playing[t] === s && sessionRec) {
        send(H, P, '/live/song/set/session_record', {type: 'i', value: 0})
    } else if (playing[t] === s) {
        odStart(t)   // overdub only this clip; arming is restored when the overdub ends
    } else {
        if (sessionRec && armed[t]) send(H, P, '/live/song/set/session_record', {type: 'i', value: 0})
        send(H, P, '/live/clip_slot/fire', T, S)
    }
}
function clipTap(t, r, down) {
    var s = r + coff, k = cellKey(t, s), st = taps[k] || (taps[k] = {})
    if (down) {
        if (st.single) {
            clearTimeout(st.single); st.single = null; st.dbl = true
            if (foldable[t]) {   // group slot: delete this row's clips on the ARMED members (the ones just recorded)
                groupMembers(t).forEach(function(m){ if (armed[m]) { send(H, P, '/live/clip_slot/delete_clip', {type: 'i', value: m}, {type: 'i', value: s}); refreshTrack(m) } })
            } else send(H, P, '/live/clip_slot/delete_clip', {type: 'i', value: t}, {type: 'i', value: s})
            refreshTrack(t)
            return
        }
        st.long = false; st.dbl = false
        st.lt = setTimeout(function(){ st.long = true; send(H, P, '/live/song/undo'); refreshAll() }, 500)
        return
    }
    clearTimeout(st.lt)
    if (st.long || st.dbl) return
    st.single = setTimeout(function(){ st.single = null; clipAction(t, s) }, 300)
}
function askDevices(t) { if (t >= 0) ask('/live/track/get/num_devices', t) }
function pollMacros() {
    if (selected >= 0 && devCount[selected] > 0) send(H, P, '/live/device/get/parameters/value', {type: 'i', value: selected}, {type: 'i', value: 0})
}
// Probe which returns exist: not every AbletonOSC version answers num_return_tracks.
// Replies for send 0..2 of the first track raise nreturns; missing returns just give one error.
function probeSends() { var t = mixMap.length ? mixMap[0] : 0; for (var j = 0; j < 3; j++) ask('/live/track/get/send', t, j) }
function pollSends() {
    pollMacros()
    mixMap.forEach(function(i){ for (var j = 0; j < nreturns; j++) ask('/live/track/get/send', i, j) })
}

module.exports = {
    init: function() { songListen();
        tmInit()
        setInterval(tmFlushLevels, 100); setInterval(meterFlush, 100); setInterval(pollRecording, 500)
        // Live/AbletonOSC restarted? Its listeners are gone, but we would still think we subscribed: renew every 10 s
        setInterval(function(){ if (metersOn) { mListen = {}; meterListen() } }, 10000)
        send(H, P, '/live/api/set/log_level', {type: 's', value: 'error'})   // AbletonOSC: log errors only
        setInterval(function(){ if (Date.now() - tmSeen > 5000) tmInit() }, 5000)   // TotalMix (re)started? ask again
        send(H, P, '/live/song/get/num_return_tracks'); send(H, P, '/live/song/get/num_tracks') },
    unload: function() { if (poll) clearInterval(poll) },
    oscOutFilter: function(data) {
        if (data.address === '/live/song/undo' || data.address === '/live/song/redo') refreshAll()
        // only repaint everything on a real refresh, not on the 3-s set-change watch
        // page load (onCreate) or the refresh button: forget what was sent so everything is redrawn
        if (data.address === '/live/song/get/num_tracks' && !watching) {
            resetSent(); tmLevSent = {}; mLevSent = {}
            setTimeout(function(){ receive('/phone/meters', {type: 'i', value: metersOn ? 1 : 0}); receive('/phone/padch', {type: 'i', value: PAD_CH}) }, 500)
            tmInit()   // page (re)loaded: get TotalMix values again (faders start locked)
            setTimeout(function(){ layout(); renderAll(); dim() }, 300)
        }
        var st0 = {'/live/track/set/mute': muted, '/live/track/set/solo': soloed, '/live/track/set/arm': armed}[data.address]
        if (st0 && st0[data.args[0].value] !== undefined && !!st0[data.args[0].value] === !!data.args[1].value) return
        if (data.address === '/live/song/set/session_record' && !!data.args[0].value === sessionRec) return
        if (data.address === '/live/song/set/metronome') { if (!!data.args[0].value === metro) return; metro = !!data.args[0].value }
        if (data.address === '/live/track/set/volume') vols[data.args[0].value] = data.args[1].value
        if (data.address === '/live/track/set/arm') armed[data.args[0].value] = !!data.args[1].value
        if (data.address === '/live/track/set/mute' || data.address === '/live/track/set/solo') {
            var t = data.args[0].value, on = !!data.args[1].value
            if (data.address.slice(-4) === 'mute') muted[t] = on; else soloed[t] = on
            localSet[data.address.slice(-4) + t] = {v: on, at: Date.now()}
            dim()
        }
        // name button: double tap detection on the server, so slow devices (iPad mini 2) work too
        if (data.address === '/phone/cname') data.address = '/phone/name', data.args[0].value = C(data.args[0].value), data.mapped = true
        if (data.address === '/phone/name') {
            var nt = data.mapped ? data.args[0].value : M(data.args[0].value), now = Date.now()
            if (nt < 0) return
            if (lastName.t === nt && now - lastName.at < 450) {
                lastName = {}
                if (foldable[nt]) setFold(nt, !folded[nt])
            } else {
                lastName = {t: nt, at: now}
                data.address = '/phone/select'   // single tap: normal track select (handled below)
                data.args[0].value = nt; data.track = true
            }
            if (data.address === '/phone/name') return
        }
        // Ret A/B/C on the macros page: return tracks come after the normal tracks (needs the AbletonOSC patch)
        if (data.address === '/tm/vol' || data.address === '/tm/mute' || data.address === '/tm/solo') {
            var n = TMN[data.args[0].value], val = data.args[1].value
            if (n === undefined) return
            tmSend('/1/busOutput', 1)
            if (data.address === '/tm/vol') tmSend('/1/volume' + n, val)
            else tmSend('/1/' + data.address.slice(4) + '/1/' + n, val ? 1 : 0)
            return
        }
        if (data.address === '/phone/padch') {
            var ch = Math.max(1, Math.min(16, Math.round(data.args[0].value)))
            if (ch === PAD_CH) return
            PAD_CH = ch
            receive('/phone/padch', {type: 'i', value: PAD_CH})   // all devices show the same channel (no echo)
            return
        }
        if (data.address === '/phone/meters') {
            if (!!data.args[0].value === metersOn) return
            metersOn = !!data.args[0].value
            if (!metersOn) { mLev = {}; mL = {}; mR = {} }
            meterListen(); meterFlush()
            receive('/phone/meters', {type: 'i', value: metersOn ? 1 : 0})   // update all devices via the address: no echo
            return
        }
        if (data.address === '/phone/selret') {
            var rk = data.args[0].value
            if (rk >= nreturns || rawTracks < 0) return
            data.address = '/phone/select'; data.args[0].value = rawTracks + rk; data.track = true
        }
        if (data.address === '/phone/select') {
            var i = data.track ? data.args[0].value : M(data.args[0].value), old = selected
            if (i < 0) return
            selected = i
            for (var q = 1; q <= 12; q++) delete fb['m' + q]
            if (old >= 0) update(old)
            update(i)
            send(H, P, '/live/view/set/selected_track', {type: 'i', value: i})
            renderRetSel()
            askDevices(i)
            pollMacros()
            return
        }
        if (data.address === '/phone/send') {   // send knob of mixer slot -> track
            var st = M(data.args[0].value), sn2 = data.args[1].value, sv = data.args[2].value
            if (st < 0) return
            var sk3 = 's' + st + '_' + sn2
            if (Math.abs((fb[sk3] === undefined ? -1 : fb[sk3]) - sv) < 1e-6) return
            fb[sk3] = sv
            send(H, P, '/live/track/set/send', {type: 'i', value: st}, {type: 'i', value: sn2}, {type: 'f', value: sv})
            return
        }
        if (data.address === '/live/track/set/send') {
            var sk2 = 's' + data.args[0].value + '_' + data.args[1].value
            if (Math.abs((fb[sk2] === undefined ? -1 : fb[sk2]) - data.args[2].value) < 1e-6) return
            fb[sk2] = data.args[2].value
        }
        if (data.address === '/phone/macro') {
            var mk = 'm' + data.args[0].value
            if (Math.abs((fb[mk] === undefined ? -1 : fb[mk]) - data.args[1].value) < 1e-6) return
            fb[mk] = data.args[1].value
            macroTouch = Date.now()
            if (selected >= 0) send(H, P, '/live/device/set/parameter/value', {type: 'i', value: selected}, {type: 'i', value: 0}, {type: 'i', value: data.args[0].value}, {type: 'f', value: data.args[1].value})
            return
        }
        if (data.address === '/phone/trackstop') {
            var ts = C(data.args[0].value)
            if (ts < 0) return
            if (sessionRec && playing[ts] >= 0) send(H, P, '/live/song/set/session_record', {type: 'i', value: 0})
            if (pendingOD && pendingOD.t === ts) pendingOD = null
            send(H, P, '/live/track/stop_all_clips', {type: 'i', value: ts})
            return
        }
        if (data.address === '/phone/clip') {
            var ct = C(data.args[0].value)
            if (ct >= 0) clipTap(ct, data.args[1].value, data.args[2].value)
            return
        }
        // scene column: row r of the visible grid = scene r + coff
        if (data.address === '/phone/scene') {
            var sf = data.args[0].value + coff
            if (sf >= nscenes) return
            if (scenePlaying(sf)) {   // second press: stop the tracks that play this scene
                for (var tq in playing) if (playing[tq] === sf) send(H, P, '/live/track/stop_all_clips', {type: 'i', value: +tq})
            } else send(H, P, '/live/scene/fire', {type: 'i', value: sf})
            return
        }
        if (data.address === '/phone/scenerec') {
            // Live's Session Record: records into all armed tracks in the selected scene
            var sr = data.args[0].value + coff
            if (sr < nscenes) {
                send(H, P, '/live/view/set/selected_scene', {type: 'i', value: sr})
                setTimeout(function(){ send(H, P, '/live/song/trigger_session_record') }, 50)
            }
            return
        }
        if (data.address === '/phone/scroll') {
            coff = Math.max(0, Math.min(Math.max(0, nscenes - 4), coff + data.args[0].value * 4))
            receive('/SET', 'cpos_m', 'Scenes ' + (coff + 1) + '–' + (coff + ROWS))
            pollClips(); renderAll(); renderScenes()
            return
        }
        if (data.address === '/phone/tempoabs') {
            if (Math.round(data.args[0].value) === Math.round(tempo)) return
            tempoTouch = Date.now(); tempo = Math.round(data.args[0].value)
            send(H, P, '/live/song/set/tempo', {type: 'f', value: tempo})
            return
        }
        if (data.address === '/phone/tempo') {
            tempo = Math.max(20, Math.min(999, Math.round(tempo) + data.args[0].value))
            send(H, P, '/live/song/set/tempo', {type: 'f', value: tempo})
            return
        }
        if (data.address === '/phone/fold') {
            var i = M(data.args[0].value)
            if (foldable[i]) setFold(i, !folded[i])
            return
        }
        return data
    },
    oscInFilter: function(data) {
        var a = data.address, v = data.args.map(function(x){ return x.value })
        if (/error/.test(a)) console.log('[from Ableton] ' + a + ' ' + JSON.stringify(v).slice(0, 300))
        if (tmIn(a, v)) return
        switch (a) {
            case '/live/song/get/num_tracks':
                // compare with the real count: ntracks is capped at 16, so sets with more tracks refreshed every 3 s
                if (watching) { watching = false; if (v[0] === rawTracks) return; fullRefresh(); return }
                rawTracks = v[0]; ntracks = Math.min(v[0], MAXT)
                songListen()
                for (var i = 0; i < ntracks; i++) {
                    ask('/live/track/get/is_foldable', i); ask('/live/track/get/is_grouped', i);
                    ['name','color','volume','mute','solo','arm'].forEach(function(p){
                        ask('/live/track/get/' + p, i)
                        ask('/live/track/start_listen/' + p, i)
                    })
                }
                send(H, P, '/live/view/get/selected_track'); send(H, P, '/live/view/start_listen/selected_track')
                mListen = {}   // (re)loaded set: subscribe the meters again
                layout()
                probeSends(); pollSends()
                if (poll) clearInterval(poll)
                poll = setInterval(function(){ pollSends(); if (pollN++ % 3 === 0) pollClips(); if (watchN++ % 3 === 1) watch() }, 1000)
                send(H, P, '/live/song/get/num_scenes'); send(H, P, '/live/song/start_listen/session_record'); send(H, P, '/live/song/get/session_record')
                for (var q = 0; q < ntracks; q++) ['playing_slot_index','fired_slot_index'].forEach(function(p){ ask('/live/track/get/' + p, q); ask('/live/track/start_listen/' + p, q) })
                return
            case '/live/track/get/name':
                if (names[v[0]] !== undefined && names[v[0]] !== v[1]) { names[v[0]] = v[1]; fullRefresh(); return }
                if (names[v[0]] === v[1] && watchQuiet) return
                names[v[0]] = v[1]; update(v[0]); return
            case '/live/track/get/color':
                colors[v[0]] = '#' + ('000000' + Number(v[1]).toString(16)).slice(-6); update(v[0]); return
            case '/live/track/get/volume': vols[v[0]] = v[1]
                receive('/live/track/set/volume', {type: 'i', value: v[0]}, {type: 'f', value: v[1]}); return
            case '/live/track/get/mute': if (stale('mute', v[0], v[1])) return; muted[v[0]] = !!v[1]; dim(); fbSet('mute', v[0], v[1]); return
            case '/live/track/get/solo': if (stale('solo', v[0], v[1])) return; soloed[v[0]] = !!v[1]; dim(); fbSet('solo', v[0], v[1]); return
            case '/live/track/get/arm': armed[v[0]] = !!v[1]; if (playing[v[0]] >= 0) renderCell(v[0], playing[v[0]] - coff)
                fbSet(a.split('/').pop(), v[0], v[1]); return
            case '/live/track/get/output_meter_level':   // left over from an older module version: switch it off
                ask('/live/track/stop_listen/output_meter_level', v[0]); return
            case '/live/track/get/output_meter_left': mL[v[0]] = v[1]; mLev[v[0]] = Math.max(v[1], mR[v[0]] || 0); return
            case '/live/track/get/output_meter_right': mR[v[0]] = v[1]; mLev[v[0]] = Math.max(v[1], mL[v[0]] || 0); return
            case '/live/track/get/send':
                if (v[1] + 1 > nreturns) { nreturns = Math.min(v[1] + 1, 3); pollSends(); renderRetSel() }   // a reply proves this return exists
                var sk = 's' + v[0] + '_' + v[1]; if (fb[sk] === v[2]) return; fb[sk] = v[2]; if (mixOf[v[0]] !== undefined) receive('/SET', 'send_' + mixOf[v[0]] + '_' + 'ABC'[v[1]] + '_m', v[2]); return
            case '/live/track/get/is_foldable': foldable[v[0]] = !!v[1]; update(v[0]); layout()
                if (v[1]) ask('/live/track/get/fold_state', v[0])
                return
            case '/live/track/get/fold_state':   // group folded/unfolded in Ableton
                if (!!v[1] === !!folded[v[0]]) return
                folded[v[0]] = !!v[1]; update(v[0]); layout(); return
            case '/live/track/get/is_grouped': grouped[v[0]] = !!v[1]; layout(); return
            case '/live/view/get/selected_track':
                var old = selected; selected = v[0]; askDevices(selected)
                if (old !== selected) for (var q2 = 1; q2 <= 12; q2++) delete fb['m' + q2]
                if (old >= 0) update(old)
                update(selected); renderRetSel()
                pollMacros()
                return
            case '/live/device/get/parameters/value':
                if (v[0] !== selected || Date.now() - macroTouch < 1000) return
                for (var n = 1; n <= 12; n++) if (v[2 + n] !== undefined && fb['m' + n] !== v[2 + n]) { fb['m' + n] = v[2 + n]; receive('/SET', 'macro_' + n + '_m', v[2 + n]) }
                return
            case '/live/song/get/num_return_tracks': nreturns = Math.min(v[0], 3); pollSends(); return   // read sends as soon as we know how many there are
            case '/live/song/get/is_playing':
                var pcss = JSON.stringify({css: v[0] ? PLAYCSS_ON + ' :host{background-color:rgba(143,168,42,0.45) !important}' : PLAYCSS + ' :host{background-color:rgba(143,168,42,0.25) !important}'})
                editM('play_m', pcss, JSON.stringify({noWarning: true}))
                editM('cplay_m', pcss, JSON.stringify({noWarning: true}))
                return
            case '/live/song/get/tempo':
                tempo = v[0]; receive('/SET', 'tempo_m', Math.round(tempo) + ' BPM'); if (Date.now() - tempoTouch > 1000) receive('/SET', 'tempodrag_m', Math.round(tempo)); return
            case '/live/song/get/num_scenes': nscenes = v[0]; pollClips(); return
            case '/live/song/get/session_record':
                sessionRec = !!v[0]; receive('/SET', 'csrec_m', v[0] ? 1 : 0)
                if (!sessionRec) setTimeout(odRestore, 100)
                pollRecording()
                for (var t2 in playing) if (playing[t2] >= 0) renderCell(+t2, playing[t2] - coff)
                return
            case '/live/clip/get/is_recording':
                if (playing[v[0]] !== v[1]) return
                if (!!v[2] !== !!recClip[v[0]]) { recClip[v[0]] = !!v[2]; renderCell(v[0], v[1] - coff) }
                return
            case '/live/track/get/playing_slot_index':
                var po = playing[v[0]]; playing[v[0]] = v[1]
                if (po !== v[1]) { recClip[v[0]] = false; if (v[1] >= 0 && armed[v[0]]) send(H, P, '/live/clip/get/is_recording', {type: 'i', value: v[0]}, {type: 'i', value: v[1]}) }
                if (po !== v[1]) renderScenes()
                if (pendingOD && pendingOD.t === v[0]) {
                    if (v[1] === pendingOD.s && Date.now() < pendingOD.until) send(H, P, '/live/song/set/session_record', {type: 'i', value: 1})
                    if (v[1] === pendingOD.s || Date.now() >= pendingOD.until) pendingOD = null
                }
                if (po >= 0) renderCell(v[0], po - coff)
                if (v[1] >= 0) renderCell(v[0], v[1] - coff)
                return
            case '/live/track/get/fired_slot_index':
                var fo = fired[v[0]]; fired[v[0]] = v[1]
                if (fo >= 0) renderCell(v[0], fo - coff)
                if (v[1] >= 0) renderCell(v[0], v[1] - coff)
                return
            case '/live/track/get/clips/name':
                for (var a1 = 1; a1 < v.length; a1++) {
                    var nm = v[a1], k1 = cellKey(v[0], a1 - 1), o1 = cells[k1] || (cells[k1] = {})
                    var has = !(nm === null || nm === undefined || nm === 'None')
                    if (o1.has !== has || o1.name !== nm) { o1.has = has; o1.name = has ? nm : ''; if (!has || o1.color) renderCell(v[0], a1 - 1 - coff) }  // new clip: wait for its color, paint once
                }
                return
            case '/live/track/get/clips/color':
                for (var a2 = 1; a2 < v.length; a2++) {
                    var k2 = cellKey(v[0], a2 - 1), o2 = cells[k2] || (cells[k2] = {})
                    var col = (v[a2] === null || v[a2] === undefined || v[a2] === 'None') ? null : '#' + ('000000' + Number(v[a2]).toString(16)).slice(-6)
                    if (col && o2.color !== col) { o2.color = col; renderCell(v[0], a2 - 1 - coff) }
                }
                return
            case '/live/song/get/metronome':
                metro = !!v[0]; receive('/SET', 'click_m', v[0] ? 1 : 0); receive('/SET', 'cclick', v[0] ? 1 : 0); return
            case '/live/clip_slot/get/has_clip':
                var gk = v[0] + '_' + v[1]
                if (groupFire[gk]) {   // answer to a group tap: play the clip if there is one
                    var fresh = Date.now() - groupFire[gk] < 2000; delete groupFire[gk]
                    if (fresh && v[2]) send(H, P, '/live/clip_slot/fire', {type: 'i', value: v[0]}, {type: 'i', value: v[1]})
                }
                var ck = cellKey(v[0], v[1]), cc = cells[ck] || (cells[ck] = {})
                var was = cc.has; cc.has = !!v[2]
                if (cc.has && (!was || pollN % 8 === 1)) {
                    send(H, P, '/live/clip/get/color', {type: 'i', value: v[0]}, {type: 'i', value: v[1]})
                    send(H, P, '/live/clip/get/name', {type: 'i', value: v[0]}, {type: 'i', value: v[1]})
                }
                renderCell(v[0], v[1] - coff)
                return
            case '/live/clip/get/color':
                var c1 = cells[cellKey(v[0], v[1])] || (cells[cellKey(v[0], v[1])] = {})
                c1.color = '#' + ('000000' + Number(v[2]).toString(16)).slice(-6); renderCell(v[0], v[1] - coff); return
            case '/live/clip/get/name':
                var c2 = cells[cellKey(v[0], v[1])] || (cells[cellKey(v[0], v[1])] = {})
                c2.name = v[2]; renderCell(v[0], v[1] - coff); return
            case '/live/track/get/num_devices': devCount[v[0]] = v[1]; if (v[0] === selected) pollMacros(); return
            case '/live/error': console.log('[AbletonOSC error] ' + v.join(' ')); return data
        }
        return data
    }
}
