export type Player={id:string,name:string,out?:boolean,skill?:number,position?:string,lock?:number}
export type Rule={a:string,b:string,together:boolean}
export type Config={mode:string,count:number,size:number,bench:boolean,naming:string,balanced:boolean,captains:boolean,rules:Rule[]}
export const defaults:Config={mode:'Teams',count:4,size:8,bench:false,naming:'Colours',balanced:false,captains:false,rules:[]}
export type Team={name:string,color:string,players:Player[],captain?:string}
export type Session={id:string,title:string,date:number,config:Config,teams:Team[],bench:Player[],star?:boolean}
export const colors=['#d64550','#3673dd','#09815c','#cb8700','#8951ce','#e56620','#223344','#0c98ab']
const labels=['Red','Blue','Green','Gold','Purple','Orange','Slate','Teal']
const animals=['Lions','Eagles','Tigers','Sharks','Falcons','Wolves','Bulls','Foxes']
export function parse(s:string){return s.split(/[\n,;]+/).map(n=>n.trim().replace(/^(?:\d+[.)\-:]|[-*•])\s*/,'').trim()).filter(Boolean)}
export function plan(n:number,c:Config){
const count=c.mode==='Size'?(c.bench?Math.floor(n/c.size):Math.ceil(n/c.size)):c.count
const size=c.mode==='Teams'?Math.floor(n/count):c.size
const extra=n-count*size
const error=n<2?'Add at least two players':count<2?'Reduce the size for at least two teams':count>n?'Choose fewer teams':c.mode==='Both'&&extra<0?'Short by '+(-extra)+' players. Try '+Math.floor(n/count)+' per team.':''
const bench=c.bench?Math.max(0,extra):0
const sizes=error?[]:Array.from({length:count},(_,i)=>Math.floor((n-bench)/count)+(i<(n-bench)%count?1:0))
return {count,size,extra,error,bench,sizes}
}
export function randomIndex(limit:number,next:()=>number){
const bound=2**32-(2**32%limit)
let v;do{v=next()}while(v>=bound)
return v%limit
}
export function mix<T>(list:T[],pick:(n:number)=>number){
const a=[...list]
for(let i=a.length-1;i>0;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}
return a
}
export function draw(roster:Player[],config:Config,pick:(n:number)=>number){
const active=roster.filter(p=>!p.out),{error,sizes}=plan(active.length,config)
if(error)throw Error(error)
let pool=mix(active,pick)
const teams:Team[]=sizes.map((s,i)=>({name:config.naming==='Letters'&&i<26?'Team '+String.fromCharCode(65+i):config.naming==='Animals'&&animals[i]||config.naming==='Colours'&&labels[i]||'Team '+(i+1),color:colors[i%colors.length],players:pool.splice(0,s)}))
return {teams,bench:pool}
}
