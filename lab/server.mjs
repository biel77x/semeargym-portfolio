import {createLab,startIfMain} from './session-server.mjs';
import {roles,directory,students,canViewTeam,roster,workoutView,assertWrite} from '../src/domain.mjs';
import {validWorkout,exercise} from '../src/workout-model.ts';
export function makeServer(){
 const workouts=Object.fromEntries(students.map(s=>[s.id,{revision:1,workout:{title:'Ficha de exemplo',days:[{name:'Treino A',exercises:[{...exercise(),name:'Exercício de exemplo',sets:'3',reps:'10'}]}]}}]));
 return createLab({roles,handle:async({method,path,role,json})=>{
  if(method==='GET'&&path==='/api/students')return {data:directory(role)};
  if(method==='GET'&&path==='/api/team'){if(!canViewTeam(role))throw Error('ACESSO_NEGADO');return {data:structuredClone(roster)};}
  const m=/^\/api\/workout\/([0-9a-f-]{36})$/.exec(path??'');
  if(m&&method==='GET')return {data:workoutView(role,m[1],workouts)};
  if(m&&method==='PUT'){
   const payload=await json(),id=m[1],current=workouts[id]?.revision;
   assertWrite(role,id,payload?.revision,current);
   if(!validWorkout(payload.workout)||payload.workout.days.some(d=>d.exercises.some(e=>!e.name.trim()||!e.sets.trim()||!e.reps.trim())))throw Error('FICHA_INVALIDA');
   const {title,days}=payload.workout;
   const workout={title,days:days.map(({name,exercises})=>({name,exercises:exercises.map(({name,equipment,sets,reps,rest,notes,groupId,method,videoId})=>({name,equipment,sets,reps,rest,notes,...(groupId?{groupId,method}:{}),...(videoId?{videoId}:{})}))}))};
   workouts[id]={revision:current+1,workout};
   return {data:{revision:current+1}};
  }
  return {status:404,data:{error:'NOT_FOUND'}};
 }});
}
startIfMain(import.meta.url,makeServer(),19132);
