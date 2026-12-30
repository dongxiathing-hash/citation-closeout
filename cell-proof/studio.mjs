// An optional local judge console. No remote calls or account. Accepts only predeclared table/seed
// choices; shell commands, paths and input program names are never accepted from the UI.
import http from 'node:http';import{spawn}from'node:child_process';import{readFileSync}from'node:fs';import{fileURLToPath}from'node:url';
const here=fileURLToPath(new URL('.',import.meta.url)),port=Number(process.env.CELL_STUDIO_PORT||8787);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('invalid local port');let busy=false;
const reply=(res,status,type,body)=>{res.writeHead(status,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"});res.end(body)};
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'||![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host))return reply(res,400,'text/plain','Local GET only');
 const url=new URL(req.url,'http://127.0.0.1:'+port);
 if(url.pathname==='/')return reply(res,200,'text/html; charset=utf-8',readFileSync(here+'studio.html'));
 if(url.pathname==='/studio.js')return reply(res,200,'text/javascript; charset=utf-8',readFileSync(here+'studio.js'));
 if(url.pathname!=='/api/jury')return reply(res,404,'text/plain','Not found');
 const a=url.searchParams.get('case'),seed=url.searchParams.get('seed');
 if(!['france','population','tourism'].includes(a)||!/^\d{1,9}$/.test(seed||''))return reply(res,400,'text/plain','Unknown table or invalid seed');
 if(busy)return reply(res,429,'text/plain','A local run is already active');
 busy=true;const argv=[here+'stage.mjs','--seed',seed,'--printed-draft','--table',a==='tourism'?'TOUR_OCC_ARNAT':'TPS00001',...(a==='france'?['--scope','freq=A;geo=FR;indic_de=JAN;time=2025']:['--status','any'])];
 const ch=spawn(process.execPath,argv,{cwd:here,stdio:['ignore','pipe','pipe']});let chunks=[],n=0,err='';
 ch.stdout.on('data',d=>{n+=d.length;if(n>1<<20)ch.kill();else chunks.push(d)});
 ch.stderr.on('data',d=>{if(err.length<2000)err+=String(d)});
 const timeout=setTimeout(()=>ch.kill(),30000);
 ch.on('error',()=>{clearTimeout(timeout);busy=false;if(!res.headersSent)reply(res,500,'text/plain','Could not start local judge')});
 ch.on('close',c=>{clearTimeout(timeout);busy=false;if(res.headersSent)return;if(c!==0)return reply(res,422,'text/plain',err.slice(0,500)||'Unverified snapshot: no score');
  try{const data=JSON.parse(Buffer.concat(chunks).toString());if(!data.receipts?.[0]?.grade)throw Error();reply(res,200,'application/json',JSON.stringify(data))}
  catch{reply(res,500,'text/plain','Unexpected runner output')}
 });
});server.listen(port,'127.0.0.1',()=>console.log('Citation Closeout local jury: http://127.0.0.1:'+port+' (Ctrl-C to close)'));

