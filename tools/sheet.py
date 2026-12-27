import re
r=lambda k:open(f'logo/{k}.svg').read()
n=[0]
def ic(k,w,st=''):
    n[0]+=1; s=re.sub(r'(id="|url\(#)([gm])\b',lambda m:m[1]+m[2]+str(n[0]),r(k)); return s.replace('<svg ',f'<svg width="{w}" height="{w}" style="display:block;{st}" ')
f='<style>@font-face{font-family:IT;src:url(../docs/inter-tight.woff2);font-weight:100 900}*{margin:0;box-sizing:border-box}body{font-family:IT;width:1600px;height:1000px;background:#F3F5F8;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:600px 400px}div{display:flex;align-items:center;justify-content:center;gap:36px}b{font-weight:800;letter-spacing:-.02em}</style>'
ph=lambda bg,fg,sh,k:f'<div style="background:{bg};gap:44px">'+''.join(f'<span style="text-align:center;color:{fg};font-size:24px">{ic(k,w,"margin:0 auto 12px;border-radius:"+q)}{t}</span>' for w,q,t in sh)+'</div>'
open('sheet.html','w').write(f+f'<div>{ic("icon-rounded",420)}</div><div style="background:#0F2F63;flex-direction:column;gap:60px"><span style="display:flex;align-items:center;gap:22px;color:#fff;font-size:92px">{ic("mark-on-dark",150).replace("0 0 512 512","90 0 330 512").replace("width=\"150\"","width=\"97\"")}<b>N-Indicator</b></span><span style="background:#fff;border-radius:24px;padding:14px 44px 14px 24px;display:flex;align-items:center;gap:22px;color:#12407F;font-size:92px">{ic("mark-on-light",150).replace("0 0 512 512","90 0 330 512").replace("width=\"150\"","width=\"97\"")}<b>N-Indicator</b></span></div>'
+ph('linear-gradient(135deg,#7fb2d9,#e7b98f)','#fff',[(150,'50%','N-Indicator'),(150,'34%','N-Indicator'),(150,'24%','N-Indicator')],'icon-square')+ph('#fff','#333',[(96,'24%','96'),(64,'24%','64'),(48,'24%','48'),(32,'24%','32'),(20,'24%','20')],'icon-square'))
