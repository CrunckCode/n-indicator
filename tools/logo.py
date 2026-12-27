# Draws the N-Indicator logo and every icon made from it. The N is a route: two white tracks, then a stem that is a map pin and the "i" of Indicator.
import subprocess,os,shutil
W,C,N='#FFFFFF','#FF5A3C','#0F2F63'
BG='<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1B4B97"/><stop offset="1" stop-color="#0B2550"/></linearGradient>'
def mark(white=W,coral=C,gap=N,k=1,hole=None):
    # gap: the thin line that lifts the pin off the track; 'none' cuts it out
    t=f'translate({256*(1-k):.2f} {256*(1-k):.2f}) scale({k})'
    m=f'<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><path d="M344 390V160" stroke="#000" stroke-width="84" stroke-linecap="round" fill="none"/></mask>'
    ring='M344 88a70 70 0 1 0 0 140a70 70 0 1 0 0-140Zm0 43a27 27 0 1 1 0 54a27 27 0 1 1 0-54Z'
    return f'<g transform="{t}">{m}<path d="M134 390V158L344 390" fill="none" stroke="{white}" stroke-width="62" stroke-linecap="round" stroke-linejoin="round" mask="url(#m)"/><path d="M344 390V226" fill="none" stroke="{coral}" stroke-width="62" stroke-linecap="round"/><path d="{ring}" fill="{coral}" fill-rule="evenodd"/></g>'
def svg(body,vb='0 0 512 512',defs=BG): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><defs>{defs}</defs>{body}</svg>'
F={'icon-square':svg(f'<rect width="512" height="512" fill="url(#g)"/>'+mark()),
'icon-maskable':svg(f'<rect width="512" height="512" fill="url(#g)"/>'+mark(k=.86)),
'icon-rounded':svg(f'<rect width="512" height="512" rx="174" fill="url(#g)"/>'+mark()),
'mark-on-dark':svg(mark()),'mark-on-light':svg(mark(white='#12407F')),'mark-one-colour':svg(mark(white='#111',coral='#111'))}
for k,v in F.items(): open(f'logo/{k}.svg','w').write(v)
def shot(html,out,w,h,clear=True):
    open('./_.html','w').write('<style>*{margin:0}html,body{background:transparent}</style>'+html)
    subprocess.run(['google-chrome','--headless','--no-sandbox','--disable-gpu','--hide-scrollbars','--default-background-color=00000000',f'--window-size={w},{h}',f'--screenshot={out}','./_.html'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
from PIL import Image
for k in F:
    shot(F[k].replace('<svg ','<svg width="1024" height="1024" style="display:block" '),f'logo/{k}.png',1024,1024)
def small(k,s,out,mode='RGB'): Image.open(f'logo/{k}.png').convert(mode).resize((s,s),Image.LANCZOS).save(out)
for s in(180,192,512): small('icon-square',s,f'../docs/icon-{s}.png')
small('icon-maskable',512,'../docs/icon-maskable.png'); small('icon-rounded',64,'../docs/favicon.png','RGBA')
for d,s in dict(mdpi=48,hdpi=72,xhdpi=96,xxhdpi=144,xxxhdpi=192).items():
    os.makedirs(f'android/res/mipmap-{d}',exist_ok=True); small('icon-rounded',s,f'android/res/mipmap-{d}/icon.png','RGBA')
