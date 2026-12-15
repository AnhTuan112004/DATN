import { chromium } from 'playwright';
import { readdirSync, statSync } from 'node:fs';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const root='frontend/dist/assets/';
const files=readdirSync(root).filter(name=>/^vendor-(faceapi|tfjs).*js$/.test(name));
assert.ok(files.length>1 && files.every(name=>statSync(root+name).size<1000000));
const server=await preview({root:'frontend',preview:{port:4196,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({channel:'chrome'});
try {
 const p=await browser.newPage();
 const loads=[];
 p.on('request',request=>{if(request.url().includes('vendor-tfjs'))loads.push(request.url())});
 await p.goto('http://127.0.0.1:4196/login');
 await p.locator('#login-email').waitFor();
 assert.equal(loads.length,0);
 const ok=await p.evaluate(async path=>{
   const lib=await import(path);
   const models=[lib.nets.ssdMobilenetv1,lib.nets.faceLandmark68Net,lib.nets.faceRecognitionNet];
   await Promise.all(models.map(m=>m.loadFromUri('/models')));
   return models.every(m=>m.isLoaded);
 },'/assets/'+files.find(name=>name.startsWith('vendor-faceapi')));
 assert.ok(ok);
 console.log('All three face models loaded, no TFJS on login.');
} finally {await browser.close();server.httpServer.close()}
