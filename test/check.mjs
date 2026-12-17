import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,cpSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
test('Isolated dashboard and MCP review cycle', {timeout:25000}, async()=>{
  const dir=mkdtempSync(resolve('test','fixture-'))
  for(const file of ['dashboard.mjs','server.mjs','store.mjs','roles.json','public'])cpSync(file,join(dir,file),{recursive:true})
  const web=spawn(process.execPath,['dashboard.mjs'],{cwd:dir,stdio:['ignore','pipe','inherit']})
  const client=new Client({name:'desk-test',version:'1.0.0'})
  try{
    const [line]=await once(web.stdout,'data')
    const url=new URL(line.toString().match(/http:[^\s]+/)[0])
    const call=(path,body)=>fetch(url.origin+'/'+path,{headers:{authorization:'Bearer '+url.hash.slice(1),'Content-Type':'application/json'},method:body?'POST':'GET',body:JSON.stringify(body)})
    assert.equal((await fetch(url.origin+'/board')).status,401)
    assert.equal((await fetch(url.origin+'/')).status,200)
    assert.equal((await call('create',{owner:'unknown',title:'X',brief:'Y'})).status,400)
    const created=await (await call('create',{owner:'operations',title:'Plan',brief:'sample'})).json()
    assert.equal(created.revision,1)
    await client.connect(new StdioClientTransport({command:process.execPath,args:[join(dir,'server.mjs')]}))
    const tools=await client.listTools()
    assert.deepEqual(tools.tools.map(t=>t.name).sort(),['list_tasks','read_task','submit_draft'])
    const rpc=(name,args)=>client.callTool({name,arguments:args})
    const read=async(name,args)=>JSON.parse((await rpc(name,args)).content[0].text)
    const id=created.id
    assert.equal((await read('list_tasks',{owner:'operations'})).length,1)
    assert.equal((await read('read_task',{id})).brief,'sample')
    const first={id,revision:1,body:'v1'}
    assert.equal((await read('submit_draft',first)).state,'review')
    assert.equal((await rpc('submit_draft',first)).isError,true)
    assert.equal((await call('decide',{id,revision:2,choice:'return',note:''})).status,400)
    assert.equal((await call('decide',{id,revision:2,choice:'return',note:'add dates'})).status,200)
    assert.equal((await rpc('submit_draft',first)).isError,true)
    assert.equal((await read('submit_draft',{id,revision:3,body:'v2'})).revision,4)
    assert.equal((await call('decide',{id,revision:2,choice:'accept',note:''})).status,409)
    assert.equal((await call('decide',{id,revision:4,choice:'accept',note:''})).status,200)
    assert.equal((await rpc('submit_draft',{id,revision:5,body:'v3'})).isError,true)
    const board=await (await call('board')).json()
    assert.equal(Object.keys(board.roles).length,9)
    assert.equal(board.tasks[0].state,'accepted')
    assert.equal(board.tasks[0].body,'v2')
    assert.equal(board.events.length,5)
  }finally{
    await client.close()
    if(web.exitCode===null){const done=once(web,'exit');web.kill();await done}
    if(dir.startsWith(resolve('test','fixture-')))rmSync(dir,{recursive:true,force:true,maxRetries:4})
  }
})
