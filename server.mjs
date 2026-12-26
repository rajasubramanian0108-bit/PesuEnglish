import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import fs from 'node:fs'
const db=new DatabaseSync('progress.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS accounts(name TEXT PRIMARY KEY, salt TEXT, hash BLOB, progress TEXT)')
const sessions=new Map(),hits=new Map(),token=()=>randomBytes(32).toString('hex')
const files={'index.html':'text/html; charset=utf-8','manifest.webmanifest':'application/manifest+json','sw.js':'text/javascript','icon.svg':'image/svg+xml'}
setInterval(()=>{hits.clear();for(const [k,v] of sessions)if(v.exp<Date.now())sessions.delete(k)},60000).unref()
http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0],file=path==='/'?'index.html':path.slice(1)
 if(req.method==='GET'&&Object.hasOwn(files,file)){res.setHeader('Content-Type',files[file]);return res.end(fs.readFileSync(file))}
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store')
 const reply=o=>res.end(JSON.stringify(o)),fail=error=>reply({error})
 try{
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||new URL(req.headers.origin).host!==req.headers.host)return fail('Invalid request')
 let raw='';req.setEncoding('utf8');for await(const part of req){raw+=part;if(raw.length>64000)return fail('Request too large')}
 let {name,password,state,messages}=JSON.parse(raw)
 const sid=req.headers.cookie?.match(/(?:^|; )pesu=([a-f0-9]+)/)?.[1],session=sessions.get(sid)
 const valid=s=>s&&Number.isInteger(s.d)&&s.d>=0&&s.d<100&&Number.isInteger(s.i)&&s.i>=0&&s.i<10&&Array.isArray(s.done)&&s.done.every(Number.isInteger)
 if(path==='/api/logout'){sessions.delete(sid);res.setHeader('Set-Cookie','pesu=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict');return reply({})}
 if(path==='/api/register'||path==='/api/login'){
 const ip=req.socket.remoteAddress;hits.set(ip,(hits.get(ip)||0)+1);if(hits.get(ip)>15)return fail('Wait a minute before retrying.')
 if(typeof name!=='string'||!/^\w{3,32}$/.test(name)||typeof password!=='string'||password.length<10||password.length>128)return fail('Username 3–32 letters, digits or underscores. Password 10–128 characters.')
 let a=db.prepare('SELECT * FROM accounts WHERE name=?').get(name)
 if(path==='/api/register'){
 if(a||!valid(state))return fail('Choose another username.')
 const salt=token();db.prepare('INSERT INTO accounts VALUES (?,?,?,?)').run(name,salt,scryptSync(password,salt,64),JSON.stringify(state))
 }else{if(!a||!timingSafeEqual(a.hash,scryptSync(password,a.salt,64)))return fail('Check username and password.');state=JSON.parse(a.progress)}
 sessions.delete(sid);let id=token();sessions.set(id,{name,exp:Date.now()+86400000})
 res.setHeader('Set-Cookie','pesu='+id+'; HttpOnly; SameSite=Strict; Path=/'+(req.headers.origin.startsWith('https:')?'; Secure':''));return reply({name,state})
 }
 if(!session||session.exp<Date.now())return fail('Sign in using the profile button first.')
 if(path==='/api/save'&&valid(state)){db.prepare('UPDATE accounts SET progress=? WHERE name=?').run(JSON.stringify(state),session.name);return reply({ok:true})}
 if(path==='/api/chat'){
 if(!process.env.OPENAI_API_KEY||!process.env.PESU_AI_USERS?.split(',').includes(session.name))return fail('AI is not enabled for this account. Try interview practice.')
 const k='ai:'+session.name;hits.set(k,(hits.get(k)||0)+1);if(hits.get(k)>6)return fail('Try again in one minute.')
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.PESU_MODEL||'gpt-4o-mini',max_completion_tokens:250,messages:[{role:'system',content:'Coach spoken English for a Tamil speaker. Correct the latest sentence gently, explain one point in Tamil, and ask one short English follow-up question.'},...messages.slice(-9).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content).slice(0,800)}))]})})
 if(!r.ok)return fail('AI service unavailable.');return reply({answer:(await r.json()).choices[0].message.content})
 }
 fail('Unsupported request')
 }catch{fail('Unable to complete request. Please try again.')}
}).listen(8080,'127.0.0.1')
