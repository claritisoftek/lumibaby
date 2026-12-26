// SPDX-License-Identifier: GPL-3.0-or-later
import { existsSync } from "node:fs";
import { build } from "esbuild";
import {
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
  cpSync,
} from "node:fs";
export async function render() {
  await build({
    entryPoints: ["motion.js"],
    bundle: true,
    minify: true,
    format: "esm",
    outfile: "dist/motion.js",
  });
}
if (process.argv[1].endsWith("build.mjs")) {
  await render();
  const files = {};
  for (const f of [
    ...readdirSync("public", { recursive: true, withFileTypes: true })
      .filter((x) => x.isFile())
      .map((x) => x.parentPath + "/" + x.name),
    "dist/motion.js",
  ]) {
    const type = {
      js: "text/javascript",
      woff2: "font/woff2",
      webp: "image/webp",
      css: "text/css",
      html: "text/html",
      svg: "image/svg+xml",
    }[f.split(".").pop()];
    files[f.slice(f.indexOf("/"))] = [type, readFileSync(f).toString("base64")];
  }
  const entry = `import {handle} from './server.js';
 const files=JSON.parse('${JSON.stringify(files)}')
 function asset(path){
 const data=files[path]
 if(!Array.isArray(data))return new Response('Not found',{status:404})
 return new Response(Uint8Array.fromBase64?Uint8Array.fromBase64(data[1]):Uint8Array.from(atob(data[1]),x=>x.charCodeAt(0)),{headers:{'content-type':data[0]+(data[0].startsWith('text/')?'; charset=utf-8':''),'cache-control':data[0].startsWith('text/')?'no-cache':'public,max-age=86400','x-content-type-options':'nosniff'}})
 }
 export default {fetch(request,env){return handle(request,env,asset)}}`;
  await build({
    stdin: { contents: entry, resolveDir: process.cwd() },
    bundle: true,
    format: "esm",
    outfile: "dist/server/index.js",
    platform: "browser",
  });
  cpSync("drizzle", "dist/drizzle", { recursive: true });
  if (existsSync(".openai/hosting.json"))
    cpSync(".openai/hosting.json", "dist/.openai/hosting.json");
}
