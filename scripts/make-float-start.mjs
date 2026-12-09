// Run after next build. Only immutable first-party scripts and styles referenced
// by the generated public homepage belong in this optional download.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
const [html=".next/server/app/index.html", statics=".next/static", dest="public/float-boot", sw="public/sw.js"]=process.argv.slice(2);
const sha=b=>createHash("sha256").update(b).digest("hex");
const htmlText=fs.readFileSync(html,"utf8");
const urls=[...new Set([...htmlText.matchAll(/(?:src|href)="(\/_next\/static\/(?:chunks|css)\/[\w./-]+\.(?:js|css))"/g)].map(m=>m[1]))];
const version=fs.readFileSync(sw,"utf8").match(/const CACHE_VERSION = "(ai-phone-pwa-v\d+)"/)?.[1];
if(!version||!urls.some(s=>s.includes("/app/page-"))||!urls.some(s=>s.endsWith(".css")))throw Error("Public page or service worker has a different format");
fs.mkdirSync(dest,{recursive:true});
const files=[], buffers=[];
for(const url of urls){
  if(url.includes(".."))throw Error("Unexpected path in homepage");
  const b=fs.readFileSync(path.join(statics,url.slice("/_next/static/".length)));
  files.push({url,bytes:b.length,sha:sha(b)});buffers.push(b);
}
const zip=gzipSync(Buffer.concat(buffers),{level:7}),parts=[];
for(let i=0;i<zip.length;i+=96*1024){
  const part=zip.subarray(i,i+96*1024),hash=sha(part);parts.push(hash);
  fs.writeFileSync(path.join(dest,hash+".bin"),part);
}
fs.writeFileSync(path.join(dest,"start.json"),JSON.stringify({format:1,cache:version+"-runtime",parts,files}));
console.log("Float alternate startup:",files.length,"assets,",parts.length,"parts,",zip.length,"bytes");
