// Synthetic accounts and fixed scopes. No real directory or identity data.
export const roles=['admin','teacher','student-a','student-b'];
export const students=Object.freeze([
 {id:'00000000-0000-4000-8000-000000000001',nome:'Aluno Exemplo A',matricula:'DEMO-001',category:'active',checkin:false},
 {id:'00000000-0000-4000-8000-000000000002',nome:'Aluno Exemplo B',matricula:'DEMO-002',category:'pass',checkin:false},
 {id:'00000000-0000-4000-8000-000000000003',nome:'Aluno Exemplo C',matricula:'DEMO-003',category:'pass',checkin:true},
 {id:'00000000-0000-4000-8000-000000000004',nome:'Aluno Exemplo D',matricula:'DEMO-004',category:'inactive',checkin:false}
]);
export const roster=Object.freeze([{name:'Professor Exemplo',id:'demo-professor'}]);
const own={'student-a':students[0].id,'student-b':students[1].id};
export function canViewWorkout(role,student){return !!student&&(['admin','teacher'].includes(role)||own[role]===student.id&&(student.category==='active'||student.category==='pass'&&student.checkin))}
export const canEditWorkout=role=>role==='teacher';
export const canViewTeam=role=>role==='admin';
export function directory(role){
 if(!roles.includes(role))throw Error('ACESSO_NEGADO');
 return students.filter(s=>['admin','teacher'].includes(role)||own[role]===s.id).map(({id,nome,matricula,category,checkin})=>({id,nome,matricula,category,checkin}));
}
export function workoutView(role,studentId,workouts){
 const student=students.find(s=>s.id===studentId);
 if(!canViewWorkout(role,student))throw Error('ACESSO_NEGADO');
 return structuredClone(workouts[studentId]??null);
}
export function assertWrite(role,studentId,expectedRevision,currentRevision){
 if(!canEditWorkout(role))throw Error('ACESSO_NEGADO');
 if(!students.some(s=>s.id===studentId))throw Error('NAO_ENCONTRADO');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision!==currentRevision)throw Error('CONFLITO_REVISAO');
}
