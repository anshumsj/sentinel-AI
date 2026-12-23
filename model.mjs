// Reproducible synthetic cohort and batch gradient descent.
function randomSource(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32
}
const sigmoid = z => 1 / (1 + Math.exp(-z))
const predict = (w,x) => sigmoid(x.reduce((sum,v,j)=>sum+v*w[j],0))
function train(){
  const random = randomSource(42)
  const samples = Array.from({length:3500},()=>{
    const x=[1, random(), Math.floor(random()*5)/4, +(random()<.38), +(random()<.4)]
    const y=+(random()<predict([-3.6,2.7,2,1.15,1.05],x))
    return {x,y}
  })
  const w=[0,0,0,0,0]
  const training=samples.slice(0,3000)
  for(let epoch=0;epoch<400;epoch++){
    const gradient=w.map(()=>0)
    for(const {x,y} of training){
      const error=y-predict(w,x)
      for(let j=0;j<w.length;j++) gradient[j]+=error*x[j]
    }
    w.forEach((_,j)=>w[j]+=gradient[j]/training.length)
  }
  const accuracy=samples.slice(3000).filter(({x,y})=>+(predict(w,x)>=.5)===y).length/500
  return {w,accuracy}
}
export const model=train()
export function score({drop,complaints,card,salary}){
  return Math.round(100*predict(model.w,[1,drop/100,complaints/4,card,salary]))
}
export function investigate(c){
  const evidence=[
    [c.drop>=20,'Balance down '+c.drop+'%',1],
    [c.complaints>0,c.complaints+' open complaint'+(c.complaints===1?'':'s'),2],
    [c.card,'No card activity',3],
    [c.salary,'Salary credit missing',4]
  ]
  const values=[0,c.drop/100,c.complaints/4,c.card,c.salary]
  const drivers=evidence.filter(([active])=>active)
    .sort((a,b)=>model.w[b[2]]*values[b[2]]-model.w[a[2]]*values[a[2]])
    .map(row=>row[1])
  return drivers.length?drivers:['No major warning signs']
}
export function strategy(c){
  if(c.complaints) return ['Schedule a relationship manager callback','Review the open complaints with the customer and agree on a resolution date before discussing any offers.']
  if(c.salary) return ['Check salary account changes','Ask whether payroll details have changed and offer help restoring direct deposits.']
  if(c.card) return ['Offer card support','Check for payment issues and offer help with card controls or a replacement.']
  if(c.drop>=20) return ['Schedule an account review','Ask about the balance change and review account options that fit the customer’s current needs.']
  return ['Continue routine monitoring','Review account activity again in 30 days. No outreach is recommended.']
}
