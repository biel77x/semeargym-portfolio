import {describe,it,expect} from "vitest";
import {exercise,appendGroup,combine,combineSelected,dissolve,editExercise,removeExercise,groupInfo,groupsValid,validWorkout,moveExercise,formatExerciseInput,formatExerciseLabel,formatWorkoutExercises} from "./workout-model";
const ex={...exercise(),name:"Exercício fictício",sets:"3",reps:"10",rest:"60 s"};
describe("sentence case exercise labels",()=>{
 it("preserves accents, spaces while typing, and numeric prefixes",()=>{
  expect(formatExerciseInput("  SUPINO RETO ")).toBe("  Supino reto ");
  expect(formatExerciseLabel("  ELEVAÇÃO PÉLVICA ")).toBe("Elevação pélvica");
  expect(formatExerciseLabel("45° LEG PRESS")).toBe("45° Leg press");
  expect(formatExerciseLabel("  ")).toBe("");
 });
 it("normalizes only exercise and equipment labels without modifying the original workout",()=>{
  const grouped=combine([{...ex,name:"SUPINO RETO",equipment:"BARRA",notes:"MANTER NOTA",videoId:"00000000-0000-4000-8000-000000000001"},{...ex,name:"REMADA BAIXA",equipment:"POLIA"}],0,"bi-set");
  const original={title:"FICHA A",days:[{name:"TREINO A",exercises:grouped}]};
  expect(formatWorkoutExercises(original)).toEqual({...original,days:[{...original.days[0],exercises:[{...grouped[0],name:"Supino reto",equipment:"Barra"},{...grouped[1],name:"Remada baixa",equipment:"Polia"}]}]});
  expect(grouped[0]!.name).toBe("SUPINO RETO");
 });
});
describe("real workout groups",()=>{
 it("adds two or three consecutive rows; reuses a blank starter",()=>{
  const bi=appendGroup([exercise()],"bi-set");expect(bi).toHaveLength(2);expect(groupsValid(bi)).toBe(true);
  const tri=appendGroup(bi,"tri-set");expect(tri).toHaveLength(5);expect(groupInfo(tri,4)).toEqual({label:"Tri-set",size:3,position:3,number:2});
 });
 it("changes group series together, without altering other exercise values",()=>{
  const bi=combine([ex,{...ex,name:"Outro"}],0,"bi-set");
  const updated=editExercise(bi,1,"sets","4");expect(updated.map(e=>e.sets)).toEqual(["4","4"]);expect(updated[1].name).toBe("Outro");
  expect(editExercise(updated,1,"reps","12")[0].reps).toBe("10");
 });
 it("dissolves groups without losing exercise fields and removes safely",()=>{
  const tri=combine([ex,ex,ex],0,"tri-set");expect(dissolve(tri,1)).toEqual([ex,ex,ex]);expect(removeExercise(tri,1)).toEqual([ex,ex]);
 });
 it("rejects missing or overlapping members, split and unequal groups",()=>{
  expect(()=>combine([ex],0,"bi-set")).toThrow();
  const two=combine([ex,ex,ex,ex],2,"bi-set");expect(()=>combine(two,0,"tri-set")).toThrow();
  expect(groupsValid([two[2],ex,two[3]])).toBe(false);
  expect(groupsValid([two[2],{...two[3],sets:"4"}])).toBe(false);
  expect(groupsValid([two[2],two[3],two[2],two[3]])).toBe(false);
 });
 it("reuses arbitrary selected exercises in original order without losing fields or increasing the count",()=>{
  const videoId="00000000-0000-4000-8000-000000000001";
  const items=[{...ex,name:"A",videoId},{...ex,name:"B"},{...ex,name:"C",sets:"4",reps:"8",notes:"Nota"},{...ex,name:"D",rest:"90 s"},{...ex,name:"E"}];
  const grouped=combineSelected(items,[3,0,2],"tri-set");
  expect(grouped.map(e=>e.name)).toEqual(["A","C","D","B","E"]);
  expect(grouped).toHaveLength(items.length);expect(groupsValid(grouped)).toBe(true);
  expect(grouped[0].videoId).toBe(videoId);expect(grouped[1]).toMatchObject({sets:"3",reps:"8",notes:"Nota"});expect(grouped[2].rest).toBe("90 s");expect(items[2].sets).toBe("4");
  expect(dissolve(grouped,1).map(e=>e.name)).toEqual(["A","C","D","B","E"]);
  const bi=combineSelected(grouped,[3,4],"bi-set");expect(groupsValid(bi)).toBe(true);expect(groupInfo(bi,4)).toMatchObject({label:"Bi-set",size:2,number:2});
 });
 it("rejects duplicates, empty rows, missing indices, selected group members and incorrect counts",()=>{
  const items=[ex,ex,exercise(),ex,ex];
  for(const indices of [[0,0],[0,2],[0,9],[0,1,3],[0,-1],[0,1.5]])expect(()=>combineSelected(items,indices,"bi-set")).toThrow();
  const grouped=combineSelected(items,[0,1],"bi-set");
  expect(()=>combineSelected(grouped,[1,3],"bi-set")).toThrow();
  expect(groupsValid(grouped)).toBe(true);
 });
 it("loads old individual and new grouped records",()=>{
  expect(validWorkout({title:"Ficha",days:[{name:"A",exercises:[ex]}]})).toBe(true);
  const plan={title:"Ficha",days:[{name:"B",exercises:combine([ex,ex,ex],0,"tri-set")}]};
  expect(validWorkout(JSON.parse(JSON.stringify(plan)))).toBe(true);
  expect(validWorkout({...plan,days:[{name:"B",exercises:[{...ex,method:"bi-set"}]}]})).toBe(false);
 });
});

describe("exercise reordering",()=>{
 const items=["A","B","C","D","E","F","G"].map((name,i)=>({...ex,name,notes:"Nota "+i,rest:(i+1)*10+" s",videoId:"00000000-0000-4000-8000-"+String(i+1).padStart(12,"0")}));
 const grouped=()=>combine(combine(items,1,"bi-set"),3,"tri-set");
 it("moves single rows without dropping or mutating any fields",()=>{
  const next=moveExercise(items,2,-1);
  expect(next).toEqual([items[0],items[2],items[1],...items.slice(3)]);
  expect(moveExercise(next,1,1)).toEqual(items);
  expect(items.map(e=>e.name)).toEqual(["A","B","C","D","E","F","G"]);
  expect(moveExercise(items,0,-1)).toBe(items);expect(moveExercise(items,6,1)).toBe(items);
 });
 it("moves entire bi-sets and tri-sets across other groups and single exercises atomically",()=>{
  const base=grouped();
  const moved=moveExercise(base,1,1);
  expect(moved.map(e=>e.name)).toEqual(["A","D","E","F","B","C","G"]);
  expect(groupsValid(moved)).toBe(true);expect(moveExercise(moved,5,-1)).toEqual(base);
  const single=moveExercise(base,0,1);
  expect(single.map(e=>e.name)).toEqual(["B","C","A","D","E","F","G"]);
  expect(groupsValid(single)).toBe(true);expect(single[0]).toBe(base[1]);
 });
 it("reorders members within their group only, preserving each prescription and link",()=>{
  const base=grouped(),next=moveExercise(base,4,-1,"member");
  expect(next.map(e=>e.name)).toEqual(["A","B","C","E","D","F","G"]);
  expect(next[3]).toBe(base[4]);expect(next[4]).toBe(base[3]);expect(groupsValid(next)).toBe(true);
  expect(moveExercise(base,1,-1,"member")).toBe(base);expect(moveExercise(base,5,1,"member")).toBe(base);expect(moveExercise(base,0,1,"member")).toBe(base);
 });
 it("rejects invalid indices and malformed groups without changes",()=>{
  expect(moveExercise(items,-1,1)).toBe(items);expect(moveExercise(items,0.5,1)).toBe(items);
  const base=grouped(),broken=[base[1]!,base[0]!,base[2]!];expect(groupsValid(broken)).toBe(false);expect(moveExercise(broken,0,1)).toBe(broken);
 });
});
