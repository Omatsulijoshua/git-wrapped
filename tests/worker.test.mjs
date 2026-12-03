import test from 'node:test';import assert from 'node:assert/strict';import worker from '../dist/server/index.js';
test('production Worker serves all application routes and real HTTP 404',async()=>{for(const path of ['/','/2026','/2025','/2024','/profiles/Omatsulijoshua','/vs/Omatsulijoshua/torvalds','/sponsor','/github-wrapped-2026','/stats','/og','/test']){const r=await worker.fetch(new Request('https://test'+path),{},{});assert.equal(r.status,200,path);assert.match(r.headers.get('content-type'),/text\/html/);assert.match(await r.text(),/id="root"/)}const r=await worker.fetch(new Request('https://test/not-a-page'),{},{});assert.equal(r.status,404)});
test('production Worker serves font/audio/assets and canonical alias',async()=>{for(const path of ['/fonts/c214ffb7f5362987-s.p.woff2','/music/techno-house.mp3','/brand/logo.svg']){const r=await worker.fetch(new Request('https://test'+path),{},{});assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength>100)}const alias=await worker.fetch(new Request('https://test/2026/omatsulijoshua'),{},{});assert.equal(alias.status,302);assert.equal(alias.headers.get('location'),'https://test/profiles/omatsulijoshua')});
test('SEO infrastructure and baseline API work in built Worker',async()=>{for(const path of ['/robots.txt','/sitemap.xml'])assert.equal((await worker.fetch(new Request('https://test'+path),{},{})).status,200);const r=await worker.fetch(new Request('https://test/profiles/Omatsulijoshua'),{},{});const html=await r.text();assert.match(html,/og:title/);assert.match(html,/2,716 commits/);const data=await worker.fetch(new Request('https://test/api/github/wrapped?username=omatsulijoshua'),{},{});assert.equal((await data.json()).username,'Omatsulijoshua')});
test('public pages select Classic by default and gate design previews behind owner permissions',async()=>{
 const {LocalD1}=await import('../server/local-db.mjs'),{readFileSync,readdirSync}=await import('node:fs');const DB=new LocalD1();
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())DB.sqlite.exec(readFileSync('drizzle/'+file,'utf8'));
 const env={DB,APP_SESSION_SECRET:'test-only-secret-with-at-least-32-characters',ADMIN_OWNER_EMAIL:'owner@example.com'};
 try{
  let html=await (await worker.fetch(new Request('https://test/'),env,{})).text();assert.match(html,/data-ui="classic"/);assert.match(html,/classic-logo.svg/);
  DB.sqlite.prepare("INSERT INTO settings(key,value,updated_at) VALUES('landingDesign',?,?)").run('"rewind"',new Date().toISOString());
  html=await (await worker.fetch(new Request('https://test/'),env,{})).text();assert.match(html,/data-ui="rewind"/);assert.match(html,/rewind-logo.svg/);
  html=await (await worker.fetch(new Request('https://test/?preview_ui=classic'),env,{})).text();assert.match(html,/data-ui="rewind"/);assert.doesNotMatch(html,/data-ui-preview/);
  html=await (await worker.fetch(new Request('https://test/?preview_ui=classic',{headers:{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'owner@example.com'}}),env,{})).text();assert.match(html,/data-ui="classic" data-ui-preview="true"/);
  assert.equal(DB.sqlite.prepare('SELECT COUNT(*) n FROM visitors').get().n,0);
 }finally{DB.close()}
});
