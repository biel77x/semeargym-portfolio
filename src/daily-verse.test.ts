import {describe,expect,it} from "vitest";
import {verseFor,verseForStudent} from "./daily-verse";
describe("daily student verse",()=>{
 const student={id:"00000000-0000-4000-8000-000000000001",nome:"Aluno de teste",matricula:"001"};
 it("keeps the dashboard verse stable and changes the student verse at midnight in Recife",()=>{
  const before=new Date("2026-12-08T02:59:59Z"),after=new Date("2026-12-08T03:00:00Z");
  expect(verseForStudent(new Date("2026-12-07T15:00:00Z"),student)).toEqual(verseForStudent(before,student));
  expect(verseForStudent(before,student)).not.toEqual(verseForStudent(after,student));
  expect(verseFor(before)).not.toEqual(verseFor(after));
 });
 it("varies between student identities, even with the same name, and remains stable for the same ID",()=>{
  const date=new Date("2026-12-07T15:00:00Z");
  expect(verseForStudent(date,student)).not.toEqual(verseForStudent(date,{...student,id:"00000000-0000-4000-8000-000000000002"}));
  expect(verseForStudent(date,student)).toEqual(verseForStudent(date,{...student,nome:"Nome atualizado"}));
 });
 it("rotates through all 31 verses without consecutive-day repetition and supports older matrícula-only inputs",()=>{
  const p={matricula:"001",nome:"Aluno"};
  const days=Array.from({length:31},(_,i)=>verseForStudent(new Date(Date.UTC(2026,11,7+i,12)),p)[0]);
  expect(new Set(days).size).toBe(31);
  expect(verseForStudent(new Date("2026-12-07T12:00:00Z"),p)).not.toEqual(verseForStudent(new Date("2026-12-07T12:00:00Z"),{...p,matricula:"002"}));
 });
});
