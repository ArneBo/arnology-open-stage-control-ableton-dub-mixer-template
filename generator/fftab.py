# Arnology Dub Mixer – touch controller for Ableton Live (iPad & iPhone)
# Copyright (C) 2026 Arne Bollinger / Arnology (https://arnology.me)
# Licensed under the GNU GPL v3 with an additional attribution term
# (GPLv3 section 7b). See LICENSE and NOTICE.

def fftab(w):
    # Fireface outputs via TotalMix FX OSC (the module talks to TotalMix on port 7001).
    # The faders start LOCKED (interaction off) and are unlocked by the module as soon as
    # TotalMix has reported the real position, so a first touch can never cause a volume jump.
    chans=["Main 1/2","Phones 7/8","Out 3/4","Out 5/6"]
    T="127.0.0.1:11000"
    strips=[]
    for i,lab in enumerate(chans):
        strips.append(w("panel",f"ffstrip_{i}",layout="vertical",expand=True,padding=4,widgets=[
            w("text",f"fflabel_{i}",value=lab,height=30,css=":host{font-size:14px;font-weight:bold}"),
            # level meter BEHIND the fader: both fill the same box (free layout), the fader on top is half transparent
            w("panel",f"ffrow_{i}",layout="default",expand=True,padding=0,widgets=[
                w("fader",f"fflev_{i}",label=False,design="compact",range={"min":0,"max":1},value=0,left=0,top=0,width="100%",height="100%",interaction=False,
                  colorWidget="#8FA82A",colorFill="#8FA82A",bypass=True,css=":host{opacity:0.55}"),
                w("fader",f"ff_{i}",label=False,design="compact",range={"min":0,"max":1},value=0,left=0,top=0,width="100%",height="100%",doubleTap=False,interaction=False,
                  colorWidget="#D69000",colorFill="#D69000",address="/tm/vol",preArgs=[i],target=[T],
                  css=":host{background:transparent !important} :host *{background-color:transparent} :host{opacity:0.75}")]),
            w("text",f"ffval_{i}",value="–",height=26),
            w("panel",f"ffms_{i}",layout="horizontal",height=40,padding=0,widgets=[
                w("button",f"ffmute_{i}",label="M",mode="toggle",on=1,off=0,expand=True,colorWidget="#D69000",address="/tm/mute",preArgs=[i],target=[T])])]))   # no solo: TotalMix outputs have none (the command only selects the channel)
    return w("tab","tab_ff",label="Fireface",layout="horizontal",widgets=strips)
