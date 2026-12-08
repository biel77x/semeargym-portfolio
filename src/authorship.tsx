import React from "react";
import {UserRound,History,CalendarClock} from "lucide-react";
export type AuthorEvent={revision:number;professor:string|null;saved_at:string};
export type Authorship={created:AuthorEvent;updated:AuthorEvent|null};
export type HistoryEvent=AuthorEvent&{action:"created"|"updated"|"deleted"};
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const event=(x:unknown):x is AuthorEvent=>record(x)&&typeof x.revision==="number"&&Number.isSafeInteger(x.revision)&&x.revision>0&&(x.professor===null||typeof x.professor==="string"&&x.professor.length<=500)&&typeof x.saved_at==="string"&&Number.isFinite(Date.parse(x.saved_at));
export function validAuthorship(x:unknown):x is Authorship{
 return record(x)&&Object.keys(x).sort().join(",")==="created,updated"&&event(x.created)&&Object.keys(x.created).sort().join(",")==="professor,revision,saved_at"&&(x.updated===null||event(x.updated)&&Object.keys(x.updated).sort().join(",")==="professor,revision,saved_at"&&x.updated.revision>x.created.revision);
}
export function validHistory(x:unknown):x is HistoryEvent[]{
 return Array.isArray(x)&&x.length<=20&&x.every(v=>event(v)&&Object.keys(v).sort().join(",")==="action,professor,revision,saved_at"&&["created","updated","deleted"].includes(String((v as Record<string,unknown>).action)));
}
export const authorName=(x:AuthorEvent)=>x.professor||"Professor sem nome disponível";
export const authorDate=(x:AuthorEvent)=>new Date(x.saved_at).toLocaleString("pt-BR",{timeZone:"America/Recife",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
export function AuthorSummary({value,compact=false}:{value:Authorship|null|undefined;compact?:boolean}){
 if(!value)return <span className="muted">Autoria não disponível</span>;
 return <div className={compact?"author-compact":"author-grid"}>
  <div className="author-item"><UserRound size={compact?15:19}/><div><small>Criado por</small><strong>{authorName(value.created)}</strong><small>{authorDate(value.created)}</small></div></div>
  <div className="author-item"><CalendarClock size={compact?15:19}/><div><small>Última atualização</small><strong>{value.updated?authorName(value.updated):"Ainda não atualizado"}</strong>{value.updated&&<small>{authorDate(value.updated)}</small>}</div></div>
 </div>
}
export function AuthorPanel({value,history,actorName,canEdit}:{value:Authorship|null;history:HistoryEvent[];actorName:string;canEdit:boolean}){
 const names={created:"Ficha criada",updated:"Ficha atualizada",deleted:"Ficha excluída"};
 return <section className="author-panel" aria-label="Responsáveis pela ficha">
  <div className="author-heading"><UserRound size={20}/><div><h3>Responsáveis pela ficha</h3><p>Registro automático pelo login do professor.</p></div></div>
  {value?<AuthorSummary value={value}/>:<p className="muted">Nenhuma ficha ativa salva.</p>}
  {canEdit&&<p className="author-current">Professor desta sessão: <strong>{actorName}</strong> · Sua identificação será registrada ao salvar.</p>}
  {history.length>0&&<details className="author-history"><summary><History size={17}/> Histórico de alterações <small>Últimas {history.length} versões</small></summary><ol>{history.map(v=><li key={v.revision}><div><strong>{names[v.action]}</strong><small>Versão #{v.revision} · {authorDate(v)}</small></div><span>{authorName(v)}</span></li>)}</ol></details>}
 </section>
}
