import hashlib,re,sys
d=sys.argv[1] if len(sys.argv)>1 else '.'
h=hashlib.sha1(open(d+'/app.js','rb').read()).hexdigest()[:8]
for f in ['index.html','sw.js']:
    s=open(f'{d}/{f}').read()
    s=re.sub(r'app\.js\?v=[0-9a-f]+','app.js?v='+h,s)
    s=re.sub(r"xiaoyuan-[0-9a-f]+","xiaoyuan-"+h,s)
    open(f'{d}/{f}','w').write(s)
print('ver',h)
