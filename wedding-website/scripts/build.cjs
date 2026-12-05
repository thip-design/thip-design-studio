const fs=require('node:fs'),path=require('node:path');
const {services,hideEcard}=require('./service-visibility.cjs');
fs.mkdirSync('public',{recursive:true});
for(const f of fs.readdirSync('.'))if(/\.(html|css|js)$/.test(f)&&!['server.js','admin-orders.html'].includes(f))fs.copyFileSync(f,path.join('public',f));
for(const file of fs.readdirSync('public').filter(f=>f.endsWith('.html'))){const p=path.join('public',file);fs.writeFileSync(p,hideEcard(fs.readFileSync(p,'utf8')))}
if(!services.ecard)fs.writeFileSync('public/ecard.html','<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/"><script>location.replace("/")</script></head><body></body></html>');
const siteScript=fs.readFileSync('public/site.js','utf8').replace('const ecardServiceEnabled=false;','const ecardServiceEnabled='+services.ecard+';');fs.writeFileSync('public/site.js',siteScript);
fs.cpSync('assets','public/assets',{recursive:true});
for(const f of ['print-order.html']){const p=path.join('public',f);let html=fs.readFileSync(p,'utf8');html=html.replace('</head>','<script src="/cloud-upload.js"></script></head>');fs.writeFileSync(p,html)}
require('esbuild').buildSync({entryPoints:['scripts/cloud-upload.js'],bundle:true,format:'iife',outfile:'public/cloud-upload.js',minify:true});
