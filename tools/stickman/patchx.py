import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read(); D='/home/claude/stick_tools/'
def rep(a,b):
    global s
    assert a in s, a[:70]; s=s.replace(a,b,1)
sim=''.join(open(D+f,encoding='utf-8').read()+'\n' for f in ['xsim1.js','xsim2.js','xsim3.js','xsim4.js'])
rep("function createSim(game,isBot,seed){", sim+"XGAMES.forEach(g=>{GAMES.push(g);GAME_INFO[g]=XINFO[g];});\nfunction createSim(game,isBot,seed){")
rep("  S.step=function(dt){","  if(!G&&XG[game])G=XG[game]({P,S,r,move,collide,steer,kill,finish,alive,pushCircle,pushRect,rankElim,seed,L:xgLayout(game,seed)});\n  S.step=function(dt){")
import os
if os.path.exists(D+'xview.js'):
    exec(open(D+'patchview.py',encoding='utf-8').read())
open(dst,'w',encoding='utf-8').write(s); print('ok',len(s))
