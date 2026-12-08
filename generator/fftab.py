# Arnology Dub Mixer – touch controller for Ableton Live (iPad & iPhone)
# Copyright (C) 2026 Arne Bollinger / Arnology (https://arnology.me)
# Licensed under the GNU GPL v3 with an additional attribution term
# (GPLv3 section 7b). See LICENSE and NOTICE.

def fftab(w):
    chans=[("Main 1/2",102),("Phones 7/8",108),("Out 3/4",104),("Out 5/6",106)]
    strips=[]
    for i,(lab,cc) in enumerate(chans):
        strips.append(w("panel",f"ffstrip_{i}",layout="vertical",expand=True,padding=4,widgets=[
            w("text",f"fflabel_{i}",value=lab,height=30,css=":host{font-size:14px;font-weight:bold}"),
            w("fader",f"ff_{i}",label=False,design="compact",range={"min":0,"max":127},step=1,value=0,expand=True,doubleTap=False,
              colorWidget="#ffffff",colorFill="#ffffff",address="/control",preArgs=[9,cc],target=["midi:totalmix"]),
            w("text",f"ffval_{i}",value="#{@{ff_%d}}"%i,height=26)]))
    return w("tab","tab_ff",label="Fireface",layout="horizontal",widgets=strips)
