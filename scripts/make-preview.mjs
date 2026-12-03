import fs from 'node:fs';
const sequence=JSON.parse(fs.readFileSync('src/bow-sequence.json','utf8'));
const files=fs.readdirSync('dist/assets');
const css=fs.readFileSync('dist/assets/'+files.find(f=>f.endsWith('.css')),'utf8');
let js=fs.readFileSync('dist/assets/'+files.find(f=>f.endsWith('.js')),'utf8');
for (const {src} of sequence.frames) {
  const data='data:image/png;base64,'+fs.readFileSync('public/'+src).toString('base64');
  if(!js.includes(src)) throw new Error('Missing bundled pose reference: '+src);
  js=js.replaceAll(src,data);
}
const music='data:audio/ogg;base64,'+fs.readFileSync('public/assets/o-canada.ogg').toString('base64');
js=js.replaceAll('assets/o-canada.ogg',music);
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>枫叶祈愿所 · 本地预览</title><style>'+css+'</style></head><body><div id="root"></div><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body></html>';
fs.mkdirSync('qa',{recursive:true});fs.writeFileSync('qa/preview.html',html);console.log('Created qa/preview.html');
const gallery='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>三拜动作 · 九帧对照</title><style>body{margin:0;background:#f1f3e8;color:#304436;font-family:system-ui;padding:24px}h1{font-size:22px}p{font-size:14px;color:#758267}main{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}figure{margin:0;text-align:center;background:#e4e9d8;border-radius:12px;padding:10px}img{width:100%;display:block}figcaption{padding:10px;font-size:14px}@media(max-width:750px){main{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:420px){main{grid-template-columns:repeat(2,minmax(0,1fr))}}</style><h1>三拜动作 · 九帧对照</h1><p>直身 → 逐步俯身 → 深拜停顿 → 沿原路径起身</p><main>'+sequence.frames.map(({src,label})=>'<figure><img src="../public/'+src+'" alt="'+label+'"><figcaption>'+label+'</figcaption></figure>').join('')+'</main></html>';
fs.writeFileSync('qa/poses.html',gallery);console.log('Created qa/poses.html ('+sequence.frames.length+' poses)');
