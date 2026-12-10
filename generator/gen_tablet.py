# Arnology Dub Mixer – touch controller for Ableton Live (tablets & phones)
# Copyright (C) 2026 Arne Bollinger / Arnology (https://arnology.me)
# Licensed under the GNU GPL v3 with an additional attribution term
# (GPLv3 section 7b). See LICENSE and NOTICE.

import urllib.parse
from cliptab import cliptab
from fftab import fftab
import json
T="127.0.0.1:11000"
def w(type,id,**k):
    d={"type":type,"id":id}; d.update(k)
    if type in ("panel","tab"): d.setdefault("colorStroke","#8FA82A"); d["css"]=d.get("css","")+" :host{border-color:#8FA82A !important}"
    if type=="button" and not id.startswith(("name_","sel_","clip_","chead_")):
        if id.startswith(("solo_","play")): d["css"]=d.get("css","")+" :host{background-color:rgba(143,168,42,0.25) !important}"
        elif d.get("colorWidget","#D69000")=="#D69000": d["css"]=d.get("css","")+" :host{background-color:#000000 !important}"
    return d
def faderstrip(i,x):
    return w("panel",f"fstrip_{i}{x}",layout="vertical",expand=True,padding=3,widgets=[
      w("text",f"name_{i}{x}",value=f"Spur {i+1}",height=24),
      w("panel",f"ms_{i}{x}",layout="horizontal",height=36,widgets=[
        w("button",f"mute_{i}{x}",label="M",mode="toggle",on=1,off=0,expand=True,colorWidget="#e0a030",bypass=True,onValue="send('127.0.0.1:11000', '/live/track/set/mute', {type:'i', value:%d}, {type:'i', value: value ? 1 : 0})" % i),
        w("button",f"solo_{i}{x}",label="S",mode="toggle",on=1,off=0,expand=True,colorWidget="#D69000",bypass=True,onValue="send('127.0.0.1:11000', '/live/track/set/solo', {type:'i', value:%d}, {type:'i', value: value ? 1 : 0})" % i)]),
      w("fader",f"vol_{i}{x}",label=False,address="/live/track/set/volume",preArgs=[i],target=[T],value=0.85,default=0.85,doubleTap=True,expand=True)])
def sendstrip(i,x):
    return w("panel",f"sstrip_{i}{x}",layout="vertical",expand=True,padding=3,widgets=[w("text",f"sname_{i}{x}",value=f"Spur {i+1}",height=24)]+[
      w("knob",f"send_{i}_{l}{x}",label=f"Send {l}",expand=True,bypass=True,onValue="send('127.0.0.1:11000', '/live/track/set/send', {type:'i', value:%d}, {type:'i', value:%d}, {type:'f', value: value})" % (i,n)) for n,l in enumerate("ABC")])
def strip(i,x,kh=70):
    s=[w("text",f"name_{i}{x}",value=f"Spur {i+1}",height=26)]
    for n,l in enumerate("ABC"):
        s.append(w("knob",f"send_{i}_{l}{x}",label=f"Send {l}",bypass=True,onValue="send('127.0.0.1:11000', '/live/track/set/send', {type:'i', value:%d}, {type:'i', value:%d}, {type:'f', value: value})" % (i,n),height=kh))
    s.append(w("button",f"mute_{i}{x}",label="M",mode="toggle",on=1,off=0,bypass=True,onValue="send('127.0.0.1:11000', '/live/track/set/mute', {type:'i', value:%d}, {type:'i', value: value ? 1 : 0})" % i,height=36,colorWidget="#e0a030"))
    s.append(w("button",f"solo_{i}{x}",label="S",mode="toggle",on=1,off=0,bypass=True,onValue="send('127.0.0.1:11000', '/live/track/set/solo', {type:'i', value:%d}, {type:'i', value: value ? 1 : 0})" % i,height=36,colorWidget="#D69000"))
    s.append(w("fader",f"vol_{i}{x}",label=False,address="/live/track/set/volume",preArgs=[i],target=[T],value=0.85,default=0.85,doubleTap=True,expand=True))
    return w("panel",f"strip_{i}{x}",layout="vertical",expand=True,widgets=s,padding=3)
def select(x,**k):
    return w("switch",f"track_select{x}",values={f"{i+1}":i for i in range(16)},value=0,address="/live/view/set/selected_track",target=[T],**k)
def transport(x,**k):
    return w("panel",f"transport{x}",layout="vertical",widgets=[
      w("panel",f"tbtns{x}",layout="horizontal",height=60,widgets=[
        w("button",f"play{x}",label=False,css=icon("play-fill"),mode="tap",on=1,bypass=True,onValue="if (value) send('127.0.0.1:11000', '/live/song/start_playing')",expand=True),
        w("button",f"stop{x}",label=False,css=icon("stop-fill"),mode="tap",on=1,bypass=True,onValue="if (value) send('127.0.0.1:11000', '/live/song/stop_playing')",expand=True),
        w("button",f"rec{x}",label=False,css=icon("record-fill","#A8101B"),mode="toggle",on=1,off=0,bypass=True,onValue="send('127.0.0.1:11000', '/live/song/set/record_mode', {type:'i', value: value ? 1 : 0})",expand=True,colorWidget="#A8101B"),
        w("button",f"loop{x}",label=False,css=icon("repeat"),mode="toggle",on=1,off=0,bypass=True,onValue="send('127.0.0.1:11000', '/live/song/set/loop', {type:'i', value: value ? 1 : 0})",expand=True)]),
      w("panel",f"tempo_row{x}",layout="horizontal",height=50,widgets=[
        w("text",f"tempo{x}",value="--- BPM",expand=True,css=":host{font-size:15px;font-weight:bold}"),
        w("knob",f"tempodrag{x}",mode="vertical",range={"min":40,"max":240},step=1,value=120,sensitivity=0.3,width=50,label=False,colorWidget="#D69000",bypass=True,
          onValue="send('127.0.0.1:11000', '/phone/tempoabs', {type:'f', value: value})"),
        w("button",f"tap{x}",label="TAP",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) send('127.0.0.1:11000', '/live/song/tap_tempo')"),
        w("button",f"click{x}",label=False,css=icon("music-note-beamed"),mode="toggle",on=1,off=0,expand=True,bypass=True,onValue="send('127.0.0.1:11000', '/live/song/set/metronome', {type:'i', value: value ? 1 : 0})")]),
      w("encoder",f"jog{x}",label="Jog",back=-0.25,forth=0.25,ticks=64,sensitivity=1,address="/live/song/jump_by",target=[T],expand=True)],**k)
def pads(x,cols,**k):
    # small header row with the MIDI channel selector, then the 8 pads
    return w("panel",f"padbox{x}",layout="vertical",padding=0,widgets=[
      w("panel",f"padhead{x}",layout="horizontal",height=34,padding=0,widgets=[
        w("text",f"padchlabel{x}",value="Pad MIDI channel",expand=True,css=":host{font-size:11px}"),
        w("dropdown","padch_m",label="Ch #{@{this}}",values={str(c):c for c in range(1,17)},value=8,width=70,address="/phone/padch",typeTags="i",target=["127.0.0.1:11000"])]),
      w("panel",f"pads{x}",layout="grid",gridTemplate=cols,expand=True,widgets=[
      w("button",f"pad_{n}{x}",label=f"Pad {n+1}",mode="push",on=127,off=0,address="/note",preArgs="#{[parseInt(@{padch_m}) || 8, %d]}" % (36+n),target=["midi:ableton"]) for n in range(8)])],**k)
def macros(x,cols,**k):
    return w("panel",f"macros{x}",layout="grid",gridTemplate=cols,widgets=[
      w("knob",f"macro_{n}{x}",label=f"Macro {n}",range={"min":0,"max":127},bypass=True,onValue="send('127.0.0.1:11000', '/phone/macro', {type:'i', value:%d}, {type:'f', value: value})" % n) for n in range(1,13)],**k)

X="_m"
def icon(name,col="#ffffff"):
    svg=open("icons/%s.svg"%name).read().replace("currentColor",col).replace('width="16" height="16"','')
    uri="data:image/svg+xml,"+urllib.parse.quote(svg)
    return ':host{position:relative} :host::after{content:"";position:absolute;top:0;left:0;right:0;bottom:0;background:url("%s") center/auto 45%% no-repeat;pointer-events:none}' % uri
COL={"A":"#8FA82A","B":"#D69000","C":"#A8101B"}
def hexcol(i): return "#{'#' + ('000000' + Number(@{col_%d}).toString(16)).slice(-6)}" % i
def btn(p,i,lab,col):
    # Plain OSC address (like the faders): feedback sent to this address updates the button
    # WITHOUT the button sending it back, so no echo loops. typeTags: AbletonOSC needs ints.
    return w("button",f"{p}_{i}{X}",label=lab,mode="toggle",on=1,off=0,expand=True,colorWidget=col,
      address="/live/track/set/%s" % p,preArgs=[i],typeTags="ii",target=[T])
def dubstrip(i,SENDS="AB",KH=48,ARM=False):
    ks=[w("knob",f"send_{i}_{l}{X}",label=False,height=46,colorWidget=COL[l],bypass=True,
          onValue="send('127.0.0.1:11000', '/phone/send', {type:'i', value:%d}, {type:'i', value:%d}, {type:'f', value: value})" % (i,n)) for n,l in enumerate(SENDS)]
    return w("panel",f"dstrip_{i}",layout="vertical",expand=True,padding=1,widgets=[
      w("button",f"name_{i}{X}",label=f"{i+1}",mode="tap",on=1,height=22,colorBg="#444444",colorText="#ffffff",css="font-size:9px;font-weight:bold;",bypass=True,
        onValue="if (value) send('127.0.0.1:11000', '/phone/name', {type:'i', value:%d})" % i)]+ks+[
      # level meter BEHIND the volume fader (fed by the module when meters are switched on)
      w("panel",f"vrow_{i}{X}",layout="default",expand=True,padding=0,widgets=[
        w("fader",f"vol_{i}{X}",label=False,design="compact",range={"min":0,"max":0.85},address="/live/track/set/volume",preArgs=[i],target=[T],value=0.85,default=0.85,doubleTap=True,snap=True,left=0,top=0,width="100%",height="100%",colorWidget="#D69000",colorFill="#D69000"),
        # meter ON TOP, touch passes through to the fader
        w("fader",f"mlev_{i}{X}",label=False,design="compact",range={"min":0,"max":1},value=0,left=0,top=0,width="100%",height="100%",interaction=False,bypass=True,
          colorWidget="#8FA82A",colorFill="#8FA82A",colorBg="rgba(0,0,0,0)",css=":host{pointer-events:none;opacity:0.85} :host *{pointer-events:none}")]),
      w("panel",f"ms_{i}{X}",layout="horizontal",height=30,padding=0,widgets=[btn("mute",i,"M","#D69000"),btn("solo",i,"S","#8FA82A")])]+([w("panel",f"arm_row_{i}{X}",layout="horizontal",height=30,padding=0,widgets=[btn("arm",i,"●","#A8101B")])] if ARM else []))
LOOP="""var n=Math.min(value,16);
for (var i=0;i<n;i++){
  send('127.0.0.1:11000','/live/track/get/name',{type:'i',value:i});
  send('127.0.0.1:11000','/live/track/get/color',{type:'i',value:i});
  send('127.0.0.1:11000','/live/track/start_listen/name',{type:'i',value:i});
  send('127.0.0.1:11000','/live/track/start_listen/color',{type:'i',value:i});
}"""
INIT="{send('127.0.0.1:11000','/live/song/get/num_return_tracks'); send('127.0.0.1:11000','/live/song/get/num_tracks')}"


open('../build/playcss.json','w').write(json.dumps([icon('play-fill'),icon('play-fill','#8FA82A')]))
selrow=w("panel","selrow",layout="horizontal",height=44,widgets=[
      w("button",f"sel_{i}{X}",label=f"{i+1}",mode="tap",on=1,expand=True,colorBg="#444444",colorText="#ffffff",css="font-size:10px;font-weight:bold;",bypass=True,
        onValue="if (value) send('127.0.0.1:11000', '/phone/select', {type:'i', value:%d})" % i) for i in range(16)]+[w("button",f"selret_{k}_m",label="Ret "+"ABC"[k],mode="tap",on=1,expand=True,colorBg="#222222",colorText="#ffffff",css=":host{font-size:10px;font-weight:bold;border-left:2px solid #D69000}",bypass=True,
        onValue="if (value) send('127.0.0.1:11000', '/phone/selret', {type:'i', value:%d})" % k) for k in range(3)])
left=w("panel","tpl",layout="vertical",width=280,widgets=[transport(X,expand=True),w("panel","util_m",layout="horizontal",height=40,padding=0,widgets=[w("button","meters_m",label="Meter",mode="toggle",on=1,off=0,expand=True,colorWidget="#4A5200",colorText="#ffffff",colorTextOn="#ffffff",address="/phone/meters",typeTags="i",target=["127.0.0.1:11000"]),w("button","refresh",label="Resync Live",mode="tap",on=1,expand=True,bypass=True,onValue="if (value) "+INIT)])])
bottom=w("panel","bottom",layout="horizontal",height=300,widgets=[left,pads(X,4,width=320),w("panel","macpanel",layout="vertical",expand=True,widgets=[selrow,macros(X,6,expand=True)])])
mixtab=w("tab","tab_mixer",label="Mixer",layout="vertical",widgets=[w("panel","mixer",layout="horizontal",expand=True,padding=1,widgets=[dubstrip(i,"ABC",60,True) for i in range(16)]),bottom])
root=w("root","root",widgets=[],tabs=[mixtab,cliptab(w,X,8,icon),fftab(w)],colorBg="#000000",colorText="#ffffff",colorWidget="#D69000",colorStroke="#8FA82A",css=":host .navigation{background-color:#4A5200 !important} :host .navigation .tablink.on{background-color:#353b00 !important}",onCreate=INIT,bypass=True)   # tab buttons dark green, yellow indicator unchanged
json.dump({"createdWith":"Open Stage Control","version":"1.26.0","type":"session","content":root},open("../sessions/ableton-tablet.json","w"),ensure_ascii=False,indent=1)
ids=[]
def walk(n):
    ids.append(n["id"]); [walk(c) for c in n.get("widgets",[])+n.get("tabs",[])]
walk(root); print(len(ids),len(set(ids)))
