export type Tab="students"|"teachers"|"edits"|"exercises"|"library"|"tutorial";
const paths:Record<Tab,string>={students:"alunos",teachers:"professores",edits:"treinos",exercises:"exercicios",library:"biblioteca",tutorial:"tutorial"};
export type GymRoute={tab:Tab;pending?:boolean;student?:string};
const uuid=/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export function gymHash(route:GymRoute){return "#/"+paths[route.tab]+(route.student?"/ficha/"+route.student:route.pending?"/pendencias":"");}
export function parseGymRoute(hash:string,role:"admin"|"teacher"):GymRoute{
 const match=/^#\/([^/]+)(?:\/(pendencias|ficha)(?:\/([^/]+))?)?$/.exec(hash);
 const tab=(Object.keys(paths) as Tab[]).find(k=>paths[k]===match?.[1]);
 if(!tab||tab==="teachers"&&role!=="admin")return {tab:"students"};
 if(match?.[2]==="pendencias"&&tab==="edits"&&!match[3])return {tab,pending:true};
 if(match?.[2]==="ficha"&&(tab==="edits"||tab==="students")&&match[3]&&uuid.test(match[3])&&(tab==="edits"||role==="teacher"))return {tab,student:match[3].toLowerCase()};
 return {tab};
}
