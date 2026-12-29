import sys,glob,os
from PIL import Image
d,o=sys.argv[1:3];n=int(sys.argv[3]) if len(sys.argv)>3 else 5
f=sorted(glob.glob(d+'/*.png'))
if len(sys.argv)>4:f=[x for x in f if any(os.path.basename(x).startswith(p) for p in sys.argv[4].split(','))]
for k in range(0,len(f),n):
    im=[Image.open(x).convert('RGB') for x in f[k:k+n]];w=sum(i.width+12 for i in im);h=max(i.height for i in im)
    s=Image.new('RGB',(w,h),(120,120,120));x=0
    for i in im:s.paste(i,(x,0));x+=i.width+12
    s.save(f'{o}{k//n}.png')
