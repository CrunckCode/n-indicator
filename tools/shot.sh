python3 - <<'P'
import base64
s=open('../docs/map.svg').read();f=base64.b64encode(open('../docs/inter-tight.woff2','rb').read()).decode() # embed
i=s.index('>')+1;open('./print.svg','w').write(s[:i]+'<style>@font-face{font-family:"Inter Tight";src:url(data:font/woff2;base64,'+f+');font-weight:100 900}</style>'+s[i:])
P
google-chrome --headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=3680,4190 --screenshot=./map.png file://$PWD/print.svg >/dev/null 2>&1
python3 -c "
from PIL import Image
m=Image.open('./map.png').convert('RGB');print(m.size)
for n,b in dict(a=(700,1100,2300,2700),b=(2100,1000,3680,2600),c=(1500,2500,3100,4000),d=(700,0,2300,1300)).items(): m.crop(b).save(f'./{n}.jpg',quality=88)
"
