export type Method="bi-set"|"tri-set";
export type Exercise={name:string;equipment:string;sets:string;reps:string;rest:string;notes:string;groupId?:string;method?:Method;videoId?:string};
export type Day={name:string;exercises:Exercise[]};
export type Workout={title:string;days:Day[]};
export const exercise=():Exercise=>({name:"",equipment:"",sets:"",reps:"",rest:"",notes:""});
export const fresh=():Workout=>({title:"Ficha de treino",days:[{name:"Treino A",exercises:[exercise()]}]});
export const isRecord=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
export const groupSize=(m:Method)=>m==="bi-set"?2:3;
export const groupLabel=(m:Method)=>m==="bi-set"?"Bi-set":"Tri-set";
export function groupsValid(es:Exercise[]):boolean {
 const seen=new Set<string>();
 for(let i=0;i<es.length;){
  const e=es[i];
  if(e.groupId===undefined&&e.method===undefined){i++;continue;}
  if(!e.groupId||!e.method||!["bi-set","tri-set"].includes(e.method)||!/^[-a-zA-Z0-9_]{1,80}$/.test(e.groupId)||seen.has(e.groupId))return false;
  const n=groupSize(e.method),members=es.slice(i,i+n);
  if(members.length!==n||members.some(x=>x.groupId!==e.groupId||x.method!==e.method||x.sets!==e.sets))return false;
  seen.add(e.groupId);i+=n;
 }
 return true;
}
export function validWorkout(x:unknown):x is Workout {
 if(!isRecord(x)||typeof x.title!=="string"||!Array.isArray(x.days)||x.days.length<1||x.days.length>7)return false;
 return x.days.every(d=>isRecord(d)&&typeof d.name==="string"&&Array.isArray(d.exercises)&&d.exercises.length>0&&d.exercises.length<=30&&d.exercises.every(e=>isRecord(e)&&["name","equipment","sets","reps","rest","notes"].every(k=>typeof e[k]==="string")&&(!("groupId" in e)||typeof e.groupId==="string")&&(!("method" in e)||e.method==="bi-set"||e.method==="tri-set")&&(!("videoId" in e)||typeof e.videoId==="string"&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(e.videoId)))&&groupsValid(d.exercises as Exercise[]));
}
export function dissolve(es:Exercise[],index:number):Exercise[]{
 const group=es[index]?.groupId;
 return es.map(e=>{if(!group||e.groupId!==group)return e;const {groupId:_,method:__,...rest}=e;return rest;});
}
export function combine(es:Exercise[],index:number,method:Method):Exercise[]{
 if(index<0||index>=es.length)throw Error("Selecione um exercício.");
 const next=dissolve(es,index),n=groupSize(method),members=next.slice(index,index+n);
 if(members.length!==n||members.some(e=>e.groupId))throw Error("Adicione os exercícios seguintes ou desagrupe os conjuntos sobrepostos.");
 const groupId=crypto.randomUUID();
 return next.map((e,i)=>i>=index&&i<index+n?{...e,groupId,method,sets:members[0].sets}:e);
}
// Combine already filled, ungrouped exercises in their original order.
// Existing fields (including demonstration video IDs) are preserved, except
// the series are harmonized with the first exercise as in every other group.
export function combineSelected(es:Exercise[],indices:number[],method:Method):Exercise[]{
 const n=groupSize(method),selected=[...new Set(indices)].sort((a,b)=>a-b);
 if(!groupsValid(es)||indices.length!==n||selected.length!==n||selected.some(i=>!Number.isInteger(i)||i<0||i>=es.length||!es[i].name.trim()||es[i].groupId||es[i].method))throw Error("Selecione "+n+" exercícios preenchidos e sem grupo da mesma divisão.");
 const chosen=new Set(selected),start=selected[0],members=selected.map(i=>es[i]);
 const ordered=[...es.slice(0,start),...members,...es.slice(start).filter((_,i)=>!chosen.has(start+i))];
 return combine(ordered,start,method);
}
export function appendGroup(es:Exercise[],method:Method):Exercise[]{
 if(es.length+groupSize(method)>30)throw Error("Limite de 30 exercícios por divisão.");
 // Reuse a completely empty last standalone row to avoid creating an orphan blank exercise.
 const last=es.at(-1),reuse=!!last&&!last.groupId&&Object.values(last).every(v=>v==="");
 const start=reuse?es.slice(0,-1):es;
 return combine([...start,...Array.from({length:groupSize(method)},exercise)],start.length,method);
}
export function editExercise(es:Exercise[],index:number,field:keyof Omit<Exercise,"groupId"|"method"|"videoId">,value:string):Exercise[]{
 const group=es[index]?.groupId;
 return es.map((e,i)=>{
 if(i!==index&&!(field==="sets"&&group&&e.groupId===group))return e;
 const next={...e,[field]:value};
 if((field==="name"||field==="equipment")&&e[field]!==value)delete next.videoId;
 return next;
 });
}
export function removeExercise(es:Exercise[],index:number):Exercise[]{return dissolve(es,index).filter((_,i)=>i!==index);}
export function groupInfo(es:Exercise[],index:number){
 const e=es[index];if(!e.groupId||!e.method)return null;
 const first=es.findIndex(x=>x.groupId===e.groupId);
 const number=new Set(es.slice(0,first+1).map(x=>x.groupId).filter(Boolean)).size;
 return {label:groupLabel(e.method),position:index-first+1,size:groupSize(e.method),number};
}

// A grouped block always travels intact when moving across the division.
// The member scope is separate so its internal prescription can be reordered.
export type MoveDirection=-1|1;
export type MoveScope="block"|"member";
// Move an entire division without changing any name, exercise, group or video.
export function moveDivision(days:Day[],index:number,direction:MoveDirection):Day[]{
 const target=index+direction;
 if(!Number.isInteger(index)||(direction!==-1&&direction!==1)||index<0||index>=days.length||target<0||target>=days.length)return days;
 return days.map((day,i)=>i===index?days[target]!:i===target?days[index]!:day);
}
export function exerciseBlock(es:Exercise[],index:number):{start:number;end:number}|null{
 const e=es[index];if(!Number.isInteger(index)||!e)return null;
 if(!e.groupId||!e.method)return {start:index,end:index+1};
 const start=es.findIndex(x=>x.groupId===e.groupId);
 return {start,end:start+groupSize(e.method)};
}
export function moveExercise(es:Exercise[],index:number,direction:MoveDirection,scope:MoveScope="block"):Exercise[]{
 if((direction!==-1&&direction!==1)||!groupsValid(es))return es;
 const block=exerciseBlock(es,index);if(!block)return es;
 const {start,end}=block;
 if(scope==="member"){
  const target=index+direction;
  if(target<start||target>=end)return es;
  return es.map((e,i)=>i===index?es[target]!:i===target?es[index]!:e);
 }
 if(scope!=="block")return es;
 const adjacent=exerciseBlock(es,direction===-1?start-1:end);
 if(!adjacent)return es;
 return direction===-1
  ?[...es.slice(0,adjacent.start),...es.slice(start,end),...es.slice(adjacent.start,start),...es.slice(end)]
  :[...es.slice(0,start),...es.slice(end,adjacent.end),...es.slice(start,end),...es.slice(adjacent.end)];
}

// Normalize only exercise labels at the persistence boundary. Group metadata,
// prescription, notes and attached video IDs stay unchanged.
// Preserve whitespace while typing; trim only on load/save.
export const formatExerciseInput=(value:string)=>value.toLocaleLowerCase("pt-BR").replace(/\p{L}/u,letter=>letter.toLocaleUpperCase("pt-BR"));
export const formatExerciseLabel=(value:string)=>formatExerciseInput(value.trim());
export function formatWorkoutExercises(workout:Workout):Workout{
 return {...workout,days:workout.days.map(day=>({...day,exercises:day.exercises.map(ex=>({...ex,name:formatExerciseLabel(ex.name),equipment:formatExerciseLabel(ex.equipment)}))}))};
}

// Insert at any destination, not just an adjacent row. A block is placed
// before an earlier target or after a later one, never inside another group.
export function moveDivisionTo(days:Day[],from:number,to:number):Day[]{
 return moveItemTo(days,from,to);
}
function moveItemTo<T>(items:T[],from:number,to:number):T[]{
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return items;
 const next=[...items];const [item]=next.splice(from,1);next.splice(to,0,item!);return next;
}
export function exerciseDropTarget(es:Exercise[],from:number,to:number,scope:MoveScope):{start:number;end:number}|null{
 if(!groupsValid(es))return null;
 const source=exerciseBlock(es,from),target=exerciseBlock(es,to);
 if(!source||!target||from===to)return null;
 if(scope==="member")return source.start===target.start&&source.end-source.start>1?{start:to,end:to+1}:null;
 if(scope!=="block"||source.start===target.start)return null;
 return target;
}
export function moveExerciseTo(es:Exercise[],from:number,to:number,scope:MoveScope="block"):Exercise[]{
 const target=exerciseDropTarget(es,from,to,scope);
 if(!target)return es;
 if(scope==="member")return moveItemTo(es,from,to);
 const {start,end}=exerciseBlock(es,from)!;
 return target.start<start
  ?[...es.slice(0,target.start),...es.slice(start,end),...es.slice(target.start,start),...es.slice(end)]
  :[...es.slice(0,start),...es.slice(end,target.end),...es.slice(start,end),...es.slice(target.end)];
}
