import {type Authorship,validAuthorship} from "./authorship";
export type Student = {id:string;nome:string|null;matricula:string|null;origem:string;email_state:"missing"|"review"|"candidate";situacao:string;category:"active"|"inactive"|"pass"|"freepass";has_workout:boolean;authorship?:Authorship|null};
export type Teacher={id:string;nome:string|null;cref:string|null;ativo:boolean|null;identity_verified:boolean};
export type Directory={status:"ok";actor:{nome:string;role:"admin"|"teacher"};summary:{total:number;missing:number;review:number;candidate:number;wellhub:number;totalpass:number;active:number;inactive:number;pass:number;freepass:number};total:number;page:number;page_size:50;students:Student[];teachers:Teacher[]};
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const keys=(x:Record<string,unknown>,k:string[])=>Object.keys(x).sort().join(",")===[...k].sort().join(",");
const id=(x:unknown)=>typeof x==="string"&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(x);
const str=(x:unknown)=>typeof x==="string"&&x.length<=500;
const nullable=(x:unknown)=>x===null||str(x);
const count=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
export function parseDirectory(x:unknown):Directory|null{
 if(!record(x)||!keys(x,["status","actor","summary","total","page","page_size","students","teachers"])||x.status!=="ok"||!record(x.actor)||!keys(x.actor,["nome","role"])||!str(x.actor.nome)||!["admin","teacher"].includes(String(x.actor.role))||!record(x.summary)||!keys(x.summary,["total","missing","review","candidate","wellhub","totalpass","active","inactive","pass","freepass"])||!Object.values(x.summary).every(count)||!count(x.total)||!count(x.page)||x.page===0||x.page_size!==50||!Array.isArray(x.students)||x.students.length>50||!Array.isArray(x.teachers)||x.actor.role==="teacher"&&x.teachers.length>0)return null;
 if(!x.students.every(s=>record(s)&&(keys(s,["id","nome","matricula","origem","email_state","situacao","category","has_workout"])||keys(s,["id","nome","matricula","origem","email_state","situacao","category","has_workout","authorship"])&&(s.has_workout===true?validAuthorship(s.authorship):s.authorship===null))&&id(s.id)&&nullable(s.nome)&&nullable(s.matricula)&&["proprio","wellhub","totalpass","nao_informado"].includes(String(s.origem))&&["missing","review","candidate"].includes(String(s.email_state))&&str(s.situacao)&&["active","inactive","pass","freepass"].includes(String(s.category))&&typeof s.has_workout==="boolean"))return null;
 if(!x.teachers.every(t=>record(t)&&keys(t,["id","nome","cref","ativo","identity_verified"])&&id(t.id)&&nullable(t.nome)&&nullable(t.cref)&&(t.ativo===null||typeof t.ativo==="boolean")&&typeof t.identity_verified==="boolean"))return null;
 return x as unknown as Directory;
}
