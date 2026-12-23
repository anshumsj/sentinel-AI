import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {model,score,investigate,strategy} from './model.mjs'

const local=name=>fileURLToPath(new URL(name,import.meta.url))
const db=new DatabaseSync(process.env.DEMO_DB || local('demo.sqlite'))
db.exec(`
 CREATE TABLE IF NOT EXISTS customers(id TEXT PRIMARY KEY,name TEXT,city TEXT,years INTEGER,card INTEGER,salary INTEGER);
 CREATE TABLE IF NOT EXISTS balances(id TEXT REFERENCES customers,month INTEGER,amount INTEGER,PRIMARY KEY(id,month));
 CREATE TABLE IF NOT EXISTS complaints(id TEXT REFERENCES customers,topic TEXT);
 CREATE INDEX IF NOT EXISTS complaint_customer ON complaints(id);
 CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY REFERENCES customers,risk INTEGER,drivers TEXT,action TEXT,detail TEXT,status TEXT,offer INTEGER,outcome TEXT);
 CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,id TEXT REFERENCES customers,actor TEXT,message TEXT,time TEXT);
 CREATE VIEW IF NOT EXISTS signals AS
 WITH history AS (
 SELECT id,month,amount,first_value(amount) OVER(PARTITION BY id ORDER BY month) AS initial FROM balances)
 SELECT c.*,round(100.0*(initial-amount)/initial) AS drop_pct,
 (SELECT count(*) FROM complaints WHERE id=c.id) AS complaints
 FROM customers c JOIN history USING(id) WHERE month=5;
`)
const run=(sql,...params)=>db.prepare(sql).run(...params)
const all=(sql,...params)=>db.prepare(sql).all(...params)
const log=(id,actor,message)=>run('INSERT INTO events VALUES(NULL,?,?,?,?)',id,actor,message,new Date().toISOString())
function check(ok,message='Invalid input'){
  if(!ok) throw Object.assign(new Error(message),{status:400})
}
const names=[
 ['Aarav Mehta','Mumbai',7,70,3,1,1,185000],
 ['Priya Nair','Kochi',4,82,1,1,1,92000],
 ['Kabir Singh','Delhi',6,61,4,1,0,132000],
 ['Ananya Rao','Bengaluru',3,59,0,1,1,260000],
 ['Rohan Das','Kolkata',8,52,3,0,1,76000],
 ['Isha Patel','Ahmedabad',2,76,0,1,0,150000],
 ['Dev Kapoor','Pune',5,31,2,0,1,108000],
 ['Meera Shah','Mumbai',4,42,1,1,0,94000],
 ['Arjun Iyer','Chennai',3,38,0,0,0,240000],
 ['Zoya Khan','Delhi',9,65,2,1,1,83000],
 ['Neha Joshi','Pune',2,54,1,1,0,162000],
 ['Veer Roy','Kolkata',5,71,0,1,1,120000]
]
function add([name,city,years,drop,count,card,salary,start]){
  const n=all('SELECT count(*) n FROM customers')[0].n
  const id='CUS-'+(10482+n)
  run('INSERT INTO customers VALUES(?,?,?,?,?,?)',id,name,city,years,card,salary)
  const pattern=[[0,.16,.10,.49,.62,1],[0,.12,.36,.26,.79,1],[0,.32,.28,.7,.88,1]][n%3]
  pattern.forEach((v,m)=>run('INSERT INTO balances VALUES(?,?,?)',id,m,Math.round(start*(1-drop*v/100))))
  for(let i=0;i<count;i++)run('INSERT INTO complaints VALUES(?,?)',id,['Service delay','Disputed fee','Support follow-up','Card dispute'][i])
  const c=all('SELECT *, drop_pct AS "drop" FROM signals WHERE id=?',id)[0]
  log(id,'Data','Retrieved six monthly balances, card and salary flags, and '+c.complaints+' open complaints.')
  const risk=score(c)
  log(id,'Risk','Logistic regression estimated '+risk+'% churn risk.')
  const drivers=investigate(c)
  log(id,'Investigation',drivers.join(' · '))
  const [action,detail]=strategy(c)
  log(id,'Strategy',action)
  run("INSERT INTO reviews VALUES(?,?,?,?,?,'Pending',0,NULL)",id,risk,JSON.stringify(drivers),action,detail)
  log(id,'Compliance','Passed with no incentive. Reviewer approval required.')
  return id
}
const money=n=>'₹'+n.toLocaleString('en-IN')
function change({op,id,offer}){
  const r=all('SELECT * FROM reviews WHERE id=?',id)[0]
  check(r,'Unknown case')
  if(op==='evaluate'){
    check(r.status==='Approved'&&!r.outcome,'Outcome already recorded or case not approved')
    const outcome=((Number(id.slice(4))*37)%100 < r.risk*.45)?'Churned':'Retained'
    run('UPDATE reviews SET outcome=? WHERE id=?',outcome,id)
    log(id,'Evaluation','Simulated day 30 · '+outcome)
    return
  }
  check(r.status==='Pending','Case already reviewed. Refresh to see the latest decision.')
  if(op==='reject'){
    run("UPDATE reviews SET status='Rejected' WHERE id=?",id)
    log(id,'Reviewer','Rejected. No action taken.')
    return
  }
  check(op==='approve' && Number.isInteger(offer)&&offer>=0&&offer<=100000)
  if(offer>2000){
    log(id,'Compliance','Blocked '+money(offer)+' incentive above the ₹2,000 limit.')
    return 'Blocked by policy. Reduce the incentive to ₹2,000 or less.'
  }
  log(id,'Compliance','Passed · '+money(offer)+' incentive within ₹2,000 limit.')
  run("UPDATE reviews SET status='Approved',offer=? WHERE id=?",offer,id)
  log(id,'Reviewer','Approved with '+money(offer)+' incentive.')
  log(id,'Simulator','Simulated action · '+r.action)
}
function reset(){
  db.exec('DELETE FROM events;DELETE FROM reviews;DELETE FROM complaints;DELETE FROM balances;DELETE FROM customers;')
  names.forEach(add)
  for(const id of ['CUS-10491','CUS-10492','CUS-10493']){
    change({id,op:'approve',offer:0})
    change({id,op:'evaluate'})
  }
}
function atomic(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const result=fn();db.exec('COMMIT');return result}
  catch(error){db.exec('ROLLBACK');throw error}
}
if(!all('SELECT 1 FROM customers LIMIT 1').length) atomic(reset)
function mutate(data){
  if(data.op==='reset'){reset();return {}}
  if(data.op==='new'){
    const {drop,count,card,salary}=data
    check([drop,count,card,salary].every(Number.isInteger)&&drop>=0&&drop<=100&&count>=0&&count<=4&&[0,1].includes(card)&&[0,1].includes(salary))
    const i=all('SELECT count(*) n FROM customers')[0].n-12
    return {selected:add([['Sana Ali','Nikhil Jain','Diya Sen','Karan Bose'][i%4],'Hyderabad',3,drop,count,card,salary,160000])}
  }
  check(typeof data.id==='string')
  return {warning:change(data)}
}
function snapshot(){
  return {accuracy:model.accuracy,events:all('SELECT * FROM events ORDER BY seq DESC'),
    cases:all('SELECT * FROM signals JOIN reviews USING(id) ORDER BY risk DESC,id').map(c=>({...c,
      drivers:JSON.parse(c.drivers),balances:all('SELECT amount FROM balances WHERE id=? ORDER BY month',c.id).map(b=>b.amount),
      topics:all('SELECT topic FROM complaints WHERE id=?',c.id).map(t=>t.topic)
    }))}
}
const port=Number(process.env.PORT||4317)
export const server=createServer(async(req,res)=>{
  const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
  try{
    check(['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0]))
    if(req.method==='GET'&&['/','/app.js','/style.css'].includes(req.url)){
      const file=req.url==='/'?'index.html':req.url.slice(1)
      res.setHeader('Content-Type',({'index.html':'text/html','app.js':'text/javascript','style.css':'text/css'})[file]+'; charset=utf-8')
      return res.end(readFileSync(local(file)))
    }
    if(req.url!=='/api')return send(404,{error:'Unknown route'})
    let result={}
    if(req.method==='POST'){
      check(req.headers['content-type']==='application/json')
      check(!req.headers.origin||req.headers.origin==='http://'+req.headers.host)
      let body=''
      for await(const chunk of req){body+=chunk;check(body.length<4096)}
      result=atomic(()=>mutate(JSON.parse(body)))
    }else check(req.method==='GET')
    send(200,{...snapshot(),...result})
  }catch(e){send(e.status||400,{error:e.message})}
})
server.listen(port,'127.0.0.1',()=>console.log('SentinelAI running at http://127.0.0.1:'+server.address().port))

