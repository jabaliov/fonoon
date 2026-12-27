import json,subprocess,io,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor as TP
from PIL import Image
F='hash.json';H=json.load(open(F)) if os.path.exists(F) else {}
ids=[i for i in json.loads(subprocess.check_output(['node','rawids.mjs'])) if i not in H]
def h(b):
    i=Image.open(io.BytesIO(b)).convert('L');w,k=i.size;i=i.crop((w//8,k//6,w*7//8,k*5//6)).resize((13,12),Image.LANCZOS);p=list(i.getdata());lo,hi=min(p),max(p)
    return [hex(sum((p[r*13+c]>p[r*13+c+1])<<(r*12+c) for r in range(12) for c in range(12)))[2:],hi-lo]
def one(i):
    o=[]
    for n in '123':
        try:o.append(h(urllib.request.urlopen(f'https://i.ytimg.com/vi/{i}/mq{n}.jpg',timeout=10).read()))
        except Exception:o.append(None)
    return i,o
print('todo',len(ids),flush=True)
with TP(10) as t:
    for k,(i,o) in enumerate(t.map(one,ids)):
        H[i]=o
        if k%1000==999:json.dump(H,open(F,'w'));print(k,flush=True)
json.dump(H,open(F,'w'));print('END',len(H),sum(1 for v in H.values() if None in v))
