import {Page,Card,T,Btn} from './ui'
import {useApp} from './state'
import type {Session} from './draw'
export function Results({s}:{s:Session}){let {generate,patch}=useApp();return <Page title={s.title} right={<Btn label="Roster" onPress={()=>patch({current:null})}/>} footer={<Btn primary label="Shuffle again" onPress={()=>generate(s)}/>}>{[...s.teams,{name:'Bench',players:s.bench}].map(t=><Card key={t.name}><T bold>{t.name}</T>{t.players.map(p=><T key={p.id}>{p.name}</T>)}</Card>)}</Page>}
