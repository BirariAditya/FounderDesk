import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import roles from './roles.json' with {type:'json'}
import {z} from 'zod'
export const role=z.enum(Object.keys(roles))
export const id=z.number().int().positive()
export const task=z.strictObject({owner:role,title:z.string().trim().min(1).max(120),brief:z.string().trim().min(1).max(6000)})
export const draft=z.strictObject({id,revision:id,body:z.string().trim().min(1).max(12000)})
export const decision=z.strictObject({id,revision:id,choice:z.enum(['accept','return']),note:z.string().trim().max(1000)})
export function openStore(path){
  if(!path){
    const dir=new URL('./data/',import.meta.url)
    mkdirSync(dir,{recursive:true})
    path=new URL('desk.sqlite',dir)
  }
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,owner TEXT,title TEXT,brief TEXT,
      state TEXT DEFAULT 'open',revision INTEGER DEFAULT 1,body TEXT DEFAULT '',note TEXT DEFAULT '',
      updated TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS events (
      seq INTEGER PRIMARY KEY,task_id INTEGER,kind TEXT,detail TEXT,stamp TEXT DEFAULT CURRENT_TIMESTAMP);`)
  function change(kind,detail,statement,params){
    db.exec('BEGIN IMMEDIATE')
    try{
      const row=db.prepare(statement+' RETURNING id,state,revision').get(...params)
      if(!row) throw Error('Conflict')
      db.prepare('INSERT INTO events(task_id,kind,detail) VALUES(?,?,?)').run(row.id,kind,detail)
      db.exec('COMMIT')
      return row
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  return {
    close:()=>db.close(),
    list:(owner,after=0)=>db.prepare('SELECT id,owner,title,state,revision,updated FROM tasks WHERE id>? AND (? IS NULL OR owner=?) ORDER BY id LIMIT 100').all(after,owner??null,owner??null),
    read:n=>db.prepare('SELECT * FROM tasks WHERE id=?').get(id.parse(n)),
    board:()=>({roles,tasks:db.prepare('SELECT * FROM tasks ORDER BY updated DESC,id DESC').all(),events:db.prepare('SELECT * FROM events ORDER BY seq DESC LIMIT 100').all()}),
    create(input){
      const {owner,title,brief}=task.parse(input)
      return change('created',title,'INSERT INTO tasks(owner,title,brief) VALUES(?,?,?)',[owner,title,brief])
    },
    submit(input){
      const {id:n,revision,body}=draft.parse(input)
      return change('submitted',body,"UPDATE tasks SET state='review',body=?,revision=revision+1,updated=CURRENT_TIMESTAMP WHERE id=? AND revision=? AND state='open'",[body,n,revision])
    },
    decide(input){
      const {id:n,revision,choice,note}=decision.parse(input)
      if(choice==='return'&&!note)throw Error('Feedback required')
      return change(choice,note,"UPDATE tasks SET state=?,note=?,revision=revision+1,updated=CURRENT_TIMESTAMP WHERE id=? AND revision=? AND state='review'",[choice==='accept'?'accepted':'open',note,n,revision])
    }
  }
}
