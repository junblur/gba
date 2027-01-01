#!/usr/bin/env python3
"""怪異ルートの5段目「四人の丼勝負」の絵（img/bowl/）と、その会話に出る丼（img/talk/bowl.png）を描く。

使い方: ~/miniconda3/bin/python3 -B tools/art/bowl_parts.py （描き直したら、tools/stamp_images.py も実行する）
人の体は描かない。隊員の後ろ姿と顔は、作者の絵（img/talk/・img/back/）を切って、大きさと色を変えるだけ。
真の姿は、作者の絵（source/true_form.webp）から背景を抜いて縮める。
"""
import math, os, random
from collections import deque
import numpy as np
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__)); IMG=os.path.normpath(os.path.join(HERE,'..','..','img')); OUT=os.path.join(IMG,'bowl')
W,H=274,262; HORIZON=146; CX=137
# 勝負に出られる人。顔の並びは、js/bowl_members.js の LOOKS と同じ
IDS='hero hirata kuroda saeki gaspar unique_shortstop unique_pitcher washio hayase teim touji akai_1 akai_2 akai_3 recruit'.split()
save=lambda im,n: im.save(os.path.join(OUT,n+'.png'),optimize=True)
talk=lambda n: Image.open(os.path.join(IMG,'talk',n+'.png')).convert('RGBA')

# ---- 真の姿。外側と、腕やツルの輪の中から背景色を抜き、明るいふちをけずる
def boss(h=212):
    im=Image.open(os.path.join(HERE,'source','true_form.webp')).convert('RGB'); w=round(im.width*h/im.height); a=np.asarray(im.resize((w,h),Image.BOX)).astype(int)
    bg=a[1,1]; near=np.abs(a-bg).sum(2)<80; out=np.zeros((h,w),bool)
    q=deque((y,x) for y in range(h) for x in range(w) if y in(0,h-1) or x in(0,w-1))
    q.extend((y,x) for y in range(int(h*.4),h) for x in range(w) if near[y,x] and abs(a[y,x][0]-a[y,x][2]-43)<14)
    while q:
        y,x=q.popleft()
        if out[y,x] or not near[y,x]: continue
        out[y,x]=1; q.extend((u,v) for u,v in((y+1,x),(y-1,x),(y,x+1),(y,x-1)) if 0<=u<h and 0<=v<w)
    for _ in range(2):
        e=np.zeros_like(out); e[1:]|=out[:-1]; e[:-1]|=out[1:]; e[:,1:]|=out[:,:-1]; e[:,:-1]|=out[:,1:]; out|=e&(a.min(2)>112)
    return Image.fromarray(np.dstack([a,(~out)*255]).astype('uint8'),'RGBA')

# ---- 背景
def leaf(d,x,y,ang,ln,col,rib=None,droop=.02,wide=5):
    """ヤシの葉1枚。軸の両側に、先ほど短い小葉が垂れる"""
    for q in range(ln):
        a=math.radians(ang); px,py=x+math.cos(a)*q,y+math.sin(a)*q+q*q*droop; k=math.sin(math.pi*min(1,(q+3)/(ln+3)))
        d.line((px,py,px-math.cos(a)*2,py+wide*k+1),fill=col); d.line((px,py,px+math.cos(a)*2,py+wide*k*.6),fill=col)
        if rib and q%2==0: d.point((px,py),fill=rib)
def palm(d,rnd,x,base,h,col,lean,rib=None,size=30):
    for k in range(h):
        t=k/h; px=x+lean*t*t; w=3-round(1.4*t); d.line((px,base-k,px+w,base-k),fill=col)
        if rib and k%7==0: d.line((px,base-k,px+w-1,base-k),fill=rib)
    tx,ty=x+lean+1,base-h
    for a in range(-172,10,20): leaf(d,tx,ty,a+rnd.randint(-5,5),rnd.randint(size-8,size),col,rib,.016)
def bush(d,rnd,y0,amp,col,hi,step=3,density=3):
    for x in range(-10,W+10,step):
        top=y0-amp*(.55+.45*math.sin(x/17)+.3*math.sin(x/6+1)); 
        for _ in range(density):
            a=rnd.uniform(-150,-30); ln=rnd.randint(7,15); bx=x+rnd.randint(-3,3); by=top+rnd.randint(4,16)
            for q in range(ln):
                w=2.2*math.sin(math.pi*(q+1)/(ln+1)); px,py=bx+math.cos(math.radians(a))*q,by+math.sin(math.radians(a))*q+q*q*.03; d.line((px-w,py,px+w,py),fill=col)
                if q>ln*.45 and rnd.random()<.55: d.point((px-w*.4,py),fill=hi)
        d.rectangle((x,min(top+10,HORIZON),x+step,HORIZON+2),fill=col)
def background(level):
    rnd=random.Random(5); im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im); hot=level/2
    for y in range(HORIZON): # 帯の境を点で混ぜる、赤黒い空
        k=y/HORIZON; lv=k*9; b=int(lv); f=lv-b
        for x in range(W):
            n=b+(1 if f>((x%2)*2+(y%2)*3%4)/4+.12 else 0); t=n/9; im.putpixel((x,y),(round(22+(70+20*hot)*t),round(8+12*t),round(18+12*t)))
    r=70+level*7; cy=52
    d.ellipse((CX-r-9,cy-r-9,CX+r+9,cy+r+9),fill=(96+14*level,24,32)); d.ellipse((CX-r,cy-r,CX+r,cy+r),fill=(140+22*level,40+4*level,42))
    for _ in range(26): a,q=rnd.random()*math.tau,rnd.random()**.5*(r-10); x,y=CX+math.cos(a)*q,cy+math.sin(a)*q; s=rnd.randint(2,6); d.ellipse((x-s,y-s*.6,x+s,y+s*.6),fill=(128+20*level,34,38))
    for sx,dr in((CX-r*.74,1),(CX+r*.74,-1)):
        pts=[(sx-dr*(k*k)*.16,cy+k*6) for k in range(-11,12)]; d.line(pts,fill=(86,18,26),width=1)
        for x,y in pts: d.line((x-4,y-2,x,y),fill=(86,18,26)); d.line((x+4,y-2,x,y),fill=(86,18,26))
    for x,h,l in((20,86,8),(52,66,-8),(226,70,8),(256,90,-10)): palm(d,rnd,x,134,h,(74+8*level,20,30),l,None,24)
    for y in range(104,HORIZON): # 奥の霧
        for x in range(W):
            if (x+y*3)%4<(y-104)/14: im.putpixel((x,y),(104+12*level,28,36))
    bush(d,rnd,126,10,(62,16,28),(96,26,36),3,2)
    for x,h,l in((0,108,16),(272,116,-20)): palm(d,rnd,x,150,h,(36,10,20),l,(66,20,28),38)
    bush(d,rnd,140,9,(34,9,19),(74,20,30),3,3)
    # 地面
    for y in range(HORIZON,H):
        k=(y-HORIZON)/(H-HORIZON); d.line((0,y,W,y),fill=(round(58+26*k+6*level),round(20+13*k),round(26+10*k)))
    for _ in range(1900):
        y=HORIZON+int((rnd.random()**.8)*(H-HORIZON)); k=(y-HORIZON)/(H-HORIZON); x=rnd.randrange(W); d.line((x,y,x+rnd.randint(1,2+int(7*k)),y),fill=rnd.choice([(48,16,23),(84,33,35),(98,42,39),(40,13,20)]))
    for x0,y0,x1,y1 in((CX-10,168,-52,H+6),(CX+10,168,326,H+6)): # 足元へ集まる白線
        for k in range(300):
            t=k/299; x,y=x0+(x1-x0)*t,y0+(y1-y0)*t; w=1+4.5*t
            if rnd.random()<.88: d.rectangle((x-w/2,y,x+w/2,y+1),fill=rnd.choice([(196,168,152),(164,130,120),(140,98,94)]))
    d.polygon([(76,222),(198,222),(232,H),(42,H)],fill=(44,13,21))
    for a0 in(168,150,132,112,92,70,50,30,12): # 根。手前ほど太い
        a0+=rnd.randint(-5,5); x,y=CX+math.cos(math.radians(a0))*40,221+rnd.randint(-2,3); ph=rnd.random()*6
        for k in range(rnd.randint(56,104)):
            a=math.radians(a0+26*math.sin(k/9+ph)); x+=math.cos(a); y+=math.sin(a)*.72; w=1+k/34
            if y>=H: break
            d.rectangle((x-w/2,y,x+w/2,y+w),fill=(24,8,13)); d.point((x-w/2,y),fill=(128+20*level,42,40))
    for x,a,ln in((-4,-58,34),(-6,-24,42),(-2,-84,26),(W+4,-122,34),(W+6,-156,42),(W+2,-96,26)): leaf(d,x,H-4,a,ln,(20,6,12),(92,24,32),.012,7) # 手前の葉
    return im

# ---- 大きな字。書体は使わず、筆の形を多角形で描く
def brush(polys,size=30):
    m=Image.new('L',(size,size)); d=ImageDraw.Draw(m); [d.polygon(p,fill=255) for p in polys]; o=Image.new('RGBA',(size,size)); o.putalpha(m); return o
SEVEN=[[(2,15),(5,12),(13,11),(24,7),(27,9),(26,12),(14,15),(5,17)],[(10,2),(15,1),(16,4),(15,21),(17,24),(23,24),(25,19),(27,19),(27,25),(24,28),(14,28),(10,24),(11,8)]]
TWO=[[(6,9),(7,6),(9,5),(12,7),(20,6),(22,3),(24,4),(26,8),(23,9),(10,11),(7,11)],[(1,23),(2,19),(5,17),(8,20),(23,18),(25,14),(27,15),(30,20),(27,22),(9,25),(3,26)]]
def black_bowl():
    """賭場の丼を、黒い漆に塗り替える。青い線は真紅に、外のふちは赤い光に"""
    im=Image.open(os.path.join(IMG,'den','bowl.png')).convert('RGBA'); a=np.asarray(im).astype(int); o=a.copy(); on=a[...,3]>0; lum=a[...,:3].mean(2)
    k=np.clip(lum/255,0,1)[...,None]; o[...,:3]=(np.array([14,5,11])+k**3*np.array([42,20,32])).astype(int)
    o[on&(a[...,2]>a[...,0]+12),:3]=(206,34,40)
    e=np.zeros_like(on); p=np.pad(on,1); e=on&~(p[:-2,1:-1]&p[2:,1:-1]&p[1:-1,:-2]&p[1:-1,2:]); o[e,:3]=(150,30,40)
    return Image.fromarray(o.astype('uint8'),'RGBA')
def night(im):
    """一面の密林。二面の景色から赤みを抜き、月のない青い夜にする"""
    a=np.asarray(im).astype(float); lum=a.mean(2,keepdims=True); o=np.clip(lum*np.array([.5,.82,.92])+np.array([2,6,12]),0,255); return Image.fromarray(o.astype('uint8'),'RGB')
def back(who):
    i=Image.open(os.path.join(IMG,'back',('own' if who=='hero' else who)+'.png')).convert('RGBA'); i=i.crop((0,0,i.width//2,i.height)); i=i.crop(i.getbbox()); i=i.resize((round(i.width*.5),round(i.height*.5)),Image.BOX)
    i.putalpha(i.split()[3].point(lambda v:255 if v>120 else 0)); return i
def faces():
    o=Image.new('RGBA',(64*len(IDS),48))
    for k,n in enumerate(IDS):
        t=talk(n); f=t.crop((0,0,t.width//5,t.height)); x0,y0,x1,_=f.getbbox(); mid=(x0+x1)//2; o.paste(f.crop((mid-32,y0,mid+32,y0+48)),(64*k,0))
    return o
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); save(black_bowl(),'bowl_black')
    for k in range(3): save(background(k).quantize(96,dither=Image.Dither.NONE),f'bg{k}')
    save(night(background(0)).quantize(96,dither=Image.Dither.NONE),'bg_night')
    save(boss(),'boss'); save(brush(SEVEN),'seven'); save(brush(TWO),'two'); save(faces(),'faces')
    for who in IDS:
        if who!='akai_1': save(back(who),'back_'+who)
    Image.open(os.path.join(IMG,'den','bowl.png')).save(os.path.join(IMG,'talk','bowl.png'),optimize=True)
    print({f:os.path.getsize(os.path.join(OUT,f)) for f in sorted(os.listdir(OUT))})
