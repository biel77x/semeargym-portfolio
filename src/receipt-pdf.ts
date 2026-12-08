// One measured PDF page, independent of the application's theme, scroll and print CSS.
// No remote requests, HTML rendering, external fonts or student-health fields.
import {jsPDF} from "jspdf";
import type {Authorship} from "./authorship";
import type {Student} from "./contract";
import {groupInfo,type Workout} from "./workout-model";
import {verseForStudent} from "./daily-verse";
export type PrintProps={workout:Workout;student:Pick<Student,"nome"|"matricula">&Partial<Pick<Student,"id">>;authorship:Authorship|null;revision:number};
export type ReceiptOptions={includeDetails?:boolean};
type TextOp={text:string;x:number;y:number;size:number;bold:boolean;align:"left"|"center"};
type RuleOp={y:number;heavy:boolean};
export type ReceiptLayout={width:number;height:number;text:TextOp[];rules:RuleOp[]};
const width=80,margin=5,available=width-margin*2,pt=25.4/72;
const opts=(height:number)=>({orientation:"portrait" as const,unit:"mm" as const,format:[width,height],compress:true,putOnlyUsedFonts:true,floatPrecision:6});
// Keep Portuguese accents, Western punctuation, and common notation supported by PDF's
// Standard 14 Helvetica font. Translate common mathematical symbols to readable equivalents;
// use explicit Unicode notation for unsupported characters instead of silently dropping them.
export function receiptText(value:string):string{
 return Array.from(value.normalize("NFC").replace(/\r\n?/g,"\n").replace(/\t/g," ").replace(/\u2212/g,"-").replace(/\u00a0/g," ")).map(c=>{
  const n=c.codePointAt(0)!;
  if(c==="\n"||n>=32&&n<=126||n>=160&&n<=255||"–—‘’“”€…•™‰ŒœŠšŽžŸ".includes(c))return c;
  if(c==="≤")return "<=";if(c==="≥")return ">=";if(c==="→")return "->";
  if(n<32||n===127)return " ";
  return "[U+"+n.toString(16).toUpperCase()+"]";
 }).join("");
}
export function layoutReceipt(props:PrintProps,index:number,now:Date,{includeDetails=false}:ReceiptOptions={}):ReceiptLayout{
 const {workout,student}=props,day=workout.days[index];
 if(!day||!day.exercises.length)throw Error("Não há exercícios na divisão selecionada.");
 const measure=new jsPDF(opts(100));
 const text:TextOp[]=[],rules:RuleOp[]=[];
 let y=3;
 function lines(value:string,size:number,bold:boolean,w:number):string[]{
  measure.setFont("helvetica",bold?"bold":"normal");measure.setFontSize(size);
  // Explicitly wrap paragraphs; long continuous words also wrap to the printable width.
  const out:string[]=[];
  for(const p of receiptText(value).split("\n")){
   const wrapped=measure.splitTextToSize(p,w-0.5) as string[];
   for(const line of wrapped.length?wrapped:[""]){
    let part="";
    for(const ch of Array.from(line)){
     if(part&&measure.getTextWidth(part+ch)>w-0.35){out.push(part);part=ch}else part+=ch;
    }
    out.push(part);
   }
  }
  return out.length?out:[""];
 }
 function block(value:string,size:number,bold:boolean,x:number,w:number,top:number,align:"left"|"center"="left"){
  const step=size*pt*1.12,ls=lines(value,size,bold,w);
  ls.forEach((line,i)=>{if(line)text.push({text:line,x:align==="center"?x+w/2:x,y:top+size*pt+i*step,size,bold,align})});
  return ls.length*step;
 }
 function line(value:string,size=11,bold=false,align:"left"|"center"="left"){y+=block(value,size,bold,margin,available,y,align)+0.5}
 function rule(heavy=false){y+=0.6;rules.push({y,heavy});y+=0.9}
 line("SEMEAR · DEMO",15,true,"center");rule(true);
 line(student.nome||"Aluno",13,true);
 if(student.matricula)line("MATR.: "+student.matricula,10.5,true);
 // Attribute the currently saved prescription to its latest recorded author,
 // not the person viewing/printing it. Never infer a missing author.
 const responsible=(props.authorship?.updated??props.authorship?.created)?.professor?.trim().split(/\s+/)[0]??"";
 const firstName=responsible?responsible[0]!.toLocaleUpperCase("pt-BR")+responsible.slice(1).toLocaleLowerCase("pt-BR"):"não informado";
 line("Professor(a): "+firstName,10.5,true);
 rule(true);line(day.name,15,true,"center");
 // Identical prescribed rests need only one printed line. When they differ,
 // print each exercise's rest (without assuming missing values).
 const rests=day.exercises.map(ex=>ex.rest.trim());
 const sharedRest=rests[0]&&rests.every(rest=>rest===rests[0])?rests[0]:"";
 if(sharedRest)line("Descanso: "+sharedRest,10.5,true,"center");
 rule(true);
 // Three columns, with mathematical wrap for long repetitions/times and exercise names.
 const nameW=41,setsW=10,repsW=available-nameW-setsW;
 const columns=(name:string,sets:string,reps:string,sz:number)=>{
  const heights=[block(name,sz,true,margin,nameW-1,y),block(sets,sz,true,margin+nameW,setsW-0.6,y,"center"),block(reps,sz,true,margin+nameW+setsW,repsW,y,"center")];
  y+=Math.max(...heights)+0.8;
 };
 columns("EXERCÍCIO","SÉR","REP",10.5);rule();
 day.exercises.forEach((ex,j)=>{
  const name=(j+1)+". "+ex.name;
  // Titles or times that would require many short column lines use the full
  // printable width instead. No tiny text or truncated values.
  if(lines(name,12,true,nameW-1).length>2||lines(ex.reps,12,true,repsW).length>2){
   line(name,12,true);line("Séries: "+ex.sets+" · Repetições/tempo: "+ex.reps,11,true);
  }else columns(name,ex.sets,ex.reps,12);
  const g=groupInfo(day.exercises,j);
  if(g)line(g.label+" "+g.number+" · "+g.position+"/"+g.size,11,true);
  const details=[includeDetails?ex.equipment:"",!sharedRest&&ex.rest.trim()?"Descanso: "+ex.rest.trim():""].filter(Boolean);
  if(details.length)line(details.join(" · "),10.5);
  if(ex.notes.trim())line("Obs.: "+ex.notes.trim(),10.5);
  y+=0.35;
 });
 rule(true);
 const [verseRef,verse]=verseForStudent(now,student);
 line("“"+verse+"”",10.5,false,"center");
 line(verseRef+" · tradução livre",10,true,"center");
 // PDF format has a maximum page size. Never clip or silently paginate.
 const height=Math.max(80,Math.ceil(y+3));
 if(!Number.isFinite(height)||height>5000)throw Error("O recibo está longo demais para uma única página. Revise a divisão ou desmarque os equipamentos opcionais antes de imprimir.");
 return {width,height,text,rules};
}
export function createReceiptPdf(props:PrintProps,index:number,now:Date,options:ReceiptOptions={}){
 const layout=layoutReceipt(props,index,now,options);
 const pdf=new jsPDF(opts(layout.height));
 pdf.setProperties({title:"SemearGym - treino do dia",creator:"SemearGym"});
 pdf.setTextColor(0);pdf.setDrawColor(0);
 for(const op of layout.text){
  pdf.setFont("helvetica",op.bold?"bold":"normal");pdf.setFontSize(op.size);
  pdf.text(op.text,op.x,op.y,{align:op.align});
 }
 for(const op of layout.rules){pdf.setLineWidth(op.heavy?0.45:0.2);pdf.line(margin,op.y,width-margin,op.y)}
 if(pdf.getNumberOfPages()!==1)throw Error("Não foi possível preparar uma única página.");
 return pdf;
}
