import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {openStore} from './store.mjs'
const token=randomBytes(32).toString('hex')
const store=openStore()
const assets={'/':['index.html','text/html'],'/ui.js':['ui.js','text/javascript'],'/style.css':['style.css','text/css']}
const app=createServer(async(req,res)=>{
  function reply(status,data,type='application/json'){
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"})
    res.end(type==='application/json'?JSON.stringify(data):data)
  }
  try{
    const host='127.0.0.1:'+app.address().port
    if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=='http://'+host))return reply(403,'Local only')
    if(req.method==='GET'&&Object.hasOwn(assets,req.url)){
      const [file,type]=assets[req.url]
      return reply(200,readFileSync(new URL('./public/'+file,import.meta.url)),type)
    }
    if(req.headers.authorization!=='Bearer '+token)return reply(401,'Reopen the private link from the terminal.')
    if(req.url==='/board'&&req.method==='GET')return reply(200,store.board())
    if(req.method!=='POST'||!['/create','/decide'].includes(req.url))return reply(404,'Unknown route')
    if(req.headers['content-type']!=='application/json')return reply(415,'Expected JSON')
    const chunks=[]
    let size=0
    for await(const chunk of req){size+=chunk.length;if(size>64000)return reply(413,'Too large');chunks.push(chunk)}
    const body=JSON.parse(Buffer.concat(chunks).toString())
    reply(200,req.url==='/create'?store.create(body):store.decide(body))
  }catch(e){reply(e.message==='Conflict'?409:400,e.message==='Conflict'?'This task changed. Refresh before deciding.':'Check the fields. A return requires feedback.')}
})
app.listen(0,'127.0.0.1',()=>console.log('Private dashboard link for this session: http://127.0.0.1:'+app.address().port+'/#'+token))
