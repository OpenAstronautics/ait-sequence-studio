const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [modules,reactPath=modules,icons=modules,tools=modules]=process.argv.slice(2).map(p=>path.resolve(p));
const esbuild=require(path.join(tools,'esbuild'));
const root=path.dirname(__dirname),read=p=>fs.readFileSync(p,'utf8');
const pkg=(dir,key)=>JSON.parse(read(path.join(dir,key,'package.json'))).version;
const packages=[[modules,'@ait/ait-ui'],[modules,'@ait/ait-sdk'],[reactPath,'react'],[reactPath,'react-dom'],[reactPath,'scheduler'],[tools,'fflate'],[icons,'lucide-react']];
const notices=packages.map(([folder,key])=>{
 const dir=path.join(folder,key);const version=pkg(folder,key);if(key.startsWith('@ait')&&version!==JSON.parse(read(path.join(__dirname,'libraries.json'))).packages[key.split('/')[1]].version)throw Error('Incorrect AIT version');
 return key+' '+version+'\n'+['NOTICE','LICENSE','LICENSE.md','LICENSE.txt'].filter(f=>fs.existsSync(path.join(dir,f))).map(f=>read(path.join(dir,f))).join('\n')
}).join('\n\n');
const built=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['app.jsx'],bundle:true,write:false,outdir:'out',legalComments:'inline',format:'iife',target:'es2022',jsx:'automatic',minify:true,nodePaths:[modules,reactPath,icons,tools],loader:{'.svg':'dataurl'},logLimit:8,alias:{'lucide-react':path.join(icons,'lucide-react'),fflate:path.join(tools,'fflate'),react:path.join(reactPath,'react'),'react-dom':path.join(reactPath,'react-dom')},define:{'process.env.NODE_ENV':'"production"','__PROTOTYPE__':'false'}});
const js=built.outputFiles.find(f=>f.path.endsWith('.js')).text,css=built.outputFiles.find(f=>f.path.endsWith('.css')).text;
const dist=path.join(root,'dist');fs.mkdirSync(dist,{recursive:true});
fs.writeFileSync(path.join(dist,'index.html'),'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"><title>AIT Sequence Studio</title><link rel="stylesheet" href="studio.css"></head><body><div id="root"></div><script src="studio.js"></script></body></html>');
fs.writeFileSync(path.join(dist,'studio.css'),css);
fs.writeFileSync(path.join(dist,'studio.js'),js);
fs.writeFileSync(path.join(root,'THIRD-PARTY.txt'),notices);
console.log('Built',js.length,packages.map(([p,k])=>k+' '+pkg(p,k)).join(', '));
