# Arnology Dub Mixer – touch controller for Ableton Live (tablets & phones)
# Copyright (C) 2026 Arne Bollinger / Arnology (https://arnology.me)
# Licensed under the GNU GPL v3 with an additional attribution term
# (GPLv3 section 7b). See LICENSE and NOTICE.

def cliptab(w,X,rows=8,icon=None):
    S="send('127.0.0.1:11000', "
    tb=w("panel","ctool",layout="horizontal",height=44,widgets=[
        w("button","cplay_m",label=False,css=icon("play-fill")+" :host{background-color:rgba(143,168,42,0.25) !important}",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/live/song/start_playing')"),
        w("button","cstopt",label=False,css=icon("stop-fill"),mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/live/song/stop_playing')"),
        w("button","cclick",label="Click",mode="toggle",on=1,off=0,expand=True,bypass=True,onValue=S+"'/live/song/set/metronome', {type:'i', value: value ? 1 : 0})"),
        w("button","cup",label="▲",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/phone/scroll', {type:'i', value:-1})"),
        w("button","cdown",label="▼",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/phone/scroll', {type:'i', value:1})"),
        w("text","cpos_m",value="Scenes 1–%d"%rows,expand=True),
        w("button","cundo",label="Undo",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/live/song/undo')"),
        w("button","credo",label="Redo",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/live/song/redo')"),
        w("button","cstop",label="Stop all",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+S+"'/live/song/stop_all_clips')"),
        w("button","csrec_m",label="Overdub",mode="toggle",on=1,off=0,expand=True,colorWidget="#A8101B",bypass=True,onValue=S+"'/live/song/set/session_record', {type:'i', value: value ? 1 : 0})")])
    cols=[]
    for t in range(15):   # column 16 is used for scene launch/record (see below)
        cells=[w("button",f"chead_{t}_m",label=f"{t+1}",mode="tap",on=1,height=24,colorBg="#444444",colorText="#ffffff",css=":host{font-size:9px;font-weight:bold}",bypass=True,
                 onValue="if (value) "+S+"'/phone/cname', {type:'i', value:%d})"%t)]   # tap = select, double tap = fold group
        for r in range(rows):
            cells.append(w("button",f"clip_{t}_{r}_m",label="",mode="push",on=1,off=0,expand=True,colorBg="#111111",css=":host{font-size:9px}",bypass=True,
                 onValue=S+"'/phone/clip', {type:'i', value:%d}, {type:'i', value:%d}, {type:'i', value: value ? 1 : 0})"%(t,r)))
        cells.append(w("button",f"cstop_{t}_m",label=False,css=(icon("stop-fill") if icon else ""),mode="tap",on=1,height=34,bypass=True,
                 onValue="if (value) "+S+"'/phone/trackstop', {type:'i', value:%d})"%t))
        cols.append(w("panel",f"ccol_{t}",layout="vertical",expand=True,padding=1,widgets=cells))
    # Scene column: per row ▶ fire scene and ● record into armed tracks; bottom ■ stops all clips.
    sc=[w("text","shead_m",value="Scene",height=24,css=":host{font-size:9px;font-weight:bold}")]
    for r in range(rows):
        sc.append(w("panel",f"srow_{r}",layout="vertical",expand=True,padding=0,widgets=[
            w("button",f"sfire_{r}_m",label=False,css=icon("play-fill")+" :host{background-color:rgba(143,168,42,0.25) !important}",mode="tap",on=1,expand=True,bypass=True,
              onValue="if (value) "+S+"'/phone/scene', {type:'i', value:%d})"%r),
            w("button",f"srec_{r}_m",label=False,css=icon("record-fill","#A8101B"),mode="tap",on=1,expand=True,colorWidget="#A8101B",bypass=True,
              onValue="if (value) "+S+"'/phone/scenerec', {type:'i', value:%d})"%r)]))
    sc.append(w("button","sstop_m",label=False,css=icon("stop-fill"),mode="tap",on=1,height=34,bypass=True,
              onValue="if (value) "+S+"'/live/song/stop_all_clips')"))
    cols.append(w("panel","ccol_scene",layout="vertical",expand=True,padding=1,widgets=sc))
    return w("tab","tab_clips",label="Clips",layout="vertical",widgets=[tb,w("panel","cgrid",layout="horizontal",expand=True,padding=1,widgets=cols)])
