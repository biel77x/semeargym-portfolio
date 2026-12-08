import {describe,expect,it} from "vitest";
import {writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {jsPDF} from "jspdf";
import {createReceiptPdf,layoutReceipt,receiptText,type PrintProps} from "./receipt-pdf";
import type {Exercise} from "./workout-model";
import {verseForStudent} from "./daily-verse";
const date=new Date("2026-12-07T16:00:00Z");
const row=(name:string):Exercise=>({name,equipment:"Máquina",sets:"3",reps:"10–12",rest:"60 s",notes:"Ajustar a amplitude à tolerância."});
const props:PrintProps={workout:{title:"Ficha demonstrativa",days:[{name:"Treino A · Pernas",exercises:[{...row("Agachamento"),method:"bi-set",groupId:"grupo"}, {...row("Leg press"),method:"bi-set",groupId:"grupo"},...["Elevação pélvica","Cadeira extensora","Mesa flexora","Panturrilha em pé","Afundo","Agachamento búlgaro","Stiff"].map(row)]},{name:"Treino B · Superiores",exercises:[row("Supino máquina")]}]},student:{nome:"ALUNO FICTÍCIO DE TESTE",matricula:"00001"},authorship:{created:{revision:1,professor:"EXEMPLO FICTÍCIO",saved_at:"2026-12-06T13:00:00Z"},updated:null},revision:1};
function saveTest(name:string,pdf:jsPDF){
 const dir=process.env['SEMEAR_RECEIPT_TEST_DIR'];
 if(dir){mkdirSync(dir,{recursive:true});writeFileSync(join(dir,name+".pdf"),Buffer.from(pdf.output("arraybuffer")))}
}
describe("one-page 80mm PDF",()=>{
 it("is one nonblank single-division page, includes accents, grouping and notes while removing administrative data and optional equipment",()=>{
  const l=layoutReceipt(props,0,date),pdf=createReceiptPdf(props,0,date);
  expect(pdf.getNumberOfPages()).toBe(1);expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(80);expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(l.height);
  const text=l.text.map(t=>t.text).join(" ");
  expect(text).toContain("Professor(a): Exemplo");expect(text).toContain("Treino A · Pernas");expect(text).toContain("Agachamento");expect(text).toContain("Bi-set 1 · 1/2");expect(text).toContain("Descanso: 60 s");expect(text).toContain("Ajustar a amplitude à tolerância.");expect(text).not.toContain("FICTÍCIA");expect(text).not.toContain("Ficha demonstrativa");expect(text).not.toMatch(/Ficha salva|Criada por|Versão #|segunda-feira|Vídeo demonstrativo|Siga a ordem/);expect(l.text.filter(t=>t.text==="Descanso: 60 s")).toHaveLength(1);expect(text).toContain("00001");expect(text).not.toMatch(/Treino B|Supino|PAR-Q|Sessão:/);
  const [ref,verse]=verseForStudent(date,props.student);
  expect(text).toContain(verse);expect(text).toContain(ref+" · tradução livre");expect(text).not.toContain("Impresso em");
  expect(pdf.output("arraybuffer").byteLength).toBeGreaterThan(1000);
  saveTest("normal",pdf);
 });
 it("prints only the first name of the latest saved author, not the full name or an invented name",()=>{
  const updated={revision:2,professor:"  JOSÉ SÉRGIO FICTÍCIO  ",saved_at:"2026-12-07T13:00:00Z"};
  const changed={...props,revision:2,authorship:{created:props.authorship!.created,updated}};
  const text=layoutReceipt(changed,0,date).text.map(t=>t.text).join(" ");
  expect(text).toContain("Professor(a): José");expect(text).not.toContain("SÉRGIO");expect(text).not.toContain("Exemplo");
  const unknown=layoutReceipt({...changed,authorship:{...changed.authorship,updated:{...updated,professor:null}}},0,date).text.map(t=>t.text).join(" ");
  expect(unknown).toContain("Professor(a): não informado");expect(unknown).not.toContain("Exemplo");
 });
 it("always prints training notes and only requested equipment, with distinct rests preserved",()=>{
  const mixed:PrintProps={...props,workout:{...props.workout,days:[{...props.workout.days[0]!,exercises:[{...row("Supino reto"),rest:"45 s",equipment:"Barra"},{...row("Remada"),rest:"90 s",equipment:"Polia",videoId:"00000000-0000-4000-8000-000000000001"}]}]}};
  const short=layoutReceipt(mixed,0,date),detailed=layoutReceipt(mixed,0,date,{includeDetails:true});
  const compact=short.text.map(t=>t.text).join(" "),full=detailed.text.map(t=>t.text).join(" ");
  expect(compact).toContain("Descanso: 45 s");expect(compact).toContain("Descanso: 90 s");expect(compact).toContain("Ajustar a amplitude");expect(compact).not.toContain("Polia");
  expect(full).toContain("Descanso: 45 s");expect(full).toContain("Descanso: 90 s");expect(full).toContain("Barra");expect(full).toContain("Polia");expect(full).toContain("Ajustar a amplitude");expect(full).not.toContain("FICTÍCIA");expect(full).not.toContain("Vídeo demonstrativo");
  expect(detailed.height).toBeGreaterThanOrEqual(short.height);
  saveTest("detalhado",createReceiptPdf(mixed,0,date,{includeDetails:true}));
 });
 it("compacts a four-exercise workout with a single rest, preserving fonts and all exercise values",()=>{
  const four:PrintProps={...props,workout:{...props.workout,days:[{name:"Treino A · Superiores",exercises:["Supino máquina","Remada sentada","Puxada frontal","Elevação lateral"].map(name=>({...row(name),rest:"120 s",reps:"10–15",notes:""}))}]}};
  const l=layoutReceipt(four,0,date);
  expect(l.height).toBeLessThan(105);
  expect(l.text.filter(t=>t.text==="Descanso: 120 s")).toHaveLength(1);
  expect(l.text.filter(t=>t.text==="10–15")).toHaveLength(4);
  expect(l.text.every(t=>t.size>=10)).toBe(true);
  saveTest("compacto-4",createReceiptPdf(four,0,date));
 });
 it("measures the complete long division without clipping, shrinking or creating extra pages",()=>{
  const long={...props,workout:{title:"X".repeat(120),days:[{name:"Divisão "+ "Y".repeat(72),exercises:Array.from({length:30},(_,i)=>({...row("Exercício "+(i+1)+" "+"P".repeat(106)),equipment:"Equipamento "+"E".repeat(108),reps:"1234567890".repeat(4),rest:"D".repeat(40),notes:"O".repeat(470)+" · FIM "+(i+1)}))}]}};
  const l=layoutReceipt(long,0,date,{includeDetails:true}),pdf=createReceiptPdf(long,0,date,{includeDetails:true});
  expect(pdf.getNumberOfPages()).toBe(1);expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(l.height);expect(l.height).toBeGreaterThan(300);
  const measure=new jsPDF({unit:"mm"});
  for(const t of l.text){measure.setFont("helvetica",t.bold?"bold":"normal");measure.setFontSize(t.size);const w=measure.getTextWidth(t.text);expect(t.y).toBeLessThan(l.height-4);expect(t.align==="center"?t.x-w/2:t.x).toBeGreaterThanOrEqual(4.99);expect(t.align==="center"?t.x+w/2:t.x+w).toBeLessThanOrEqual(75.01);expect(t.size).toBeGreaterThanOrEqual(10)}
  expect(l.text.map(t=>t.text).join(" ")).toContain("FIM 30");saveTest("long",pdf);
 });
 it("fits a one-exercise receipt and refuses invalid division rather than producing blank page",()=>{
  const pdf=createReceiptPdf(props,1,date);expect(pdf.getNumberOfPages()).toBe(1);expect(pdf.internal.pageSize.getHeight()).toBeGreaterThanOrEqual(80);
  expect(()=>createReceiptPdf(props,2,date)).toThrow("Não há exercícios");
  saveTest("short",pdf);
 });
 it("preserves Brazilian Portuguese and renders unsupported symbols explicitly",()=>{
  expect(receiptText("Ação, PÉLVICA, 10–12, 45°, 4×12, ≥, ≤, →")).toBe("Ação, PÉLVICA, 10–12, 45°, 4×12, >=, <=, ->");
  expect(receiptText("Olá 💪")).toBe("Olá [U+1F4AA]");
 });
});
