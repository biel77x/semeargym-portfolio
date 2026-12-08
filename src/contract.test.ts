import {describe,it,expect} from "vitest";
import {parseDirectory} from "./contract";
const id="00000000-0000-4000-8000-000000000001";
const data={status:"ok",actor:{nome:"Admin fictício",role:"admin"},summary:{total:1,missing:1,review:0,candidate:0,wellhub:0,totalpass:0,active:1,inactive:0,pass:0,freepass:0},total:1,page:1,page_size:50,students:[{id,nome:"Aluno fictício",matricula:"000001",origem:"proprio",situacao:"vigente",email_state:"missing",category:"active",has_workout:false}],teachers:[{id,nome:"Professor fictício",cref:null,ativo:true,identity_verified:false}]};
describe("real directory protocol",()=>{
 it("accepts only valid projected data",()=>expect(parseDirectory(data)?.students[0].nome).toBe("Aluno fictício"));
 it("rejects unsolicited PII",()=>expect(parseDirectory({...data,students:[{...data.students[0],cpf:"000"}]})).toBeNull());
 it("rejects staff roster for teacher",()=>expect(parseDirectory({...data,actor:{nome:"Professor fictício",role:"teacher"}})).toBeNull());
 it("rejects unavailable or invalid identities",()=>{expect(parseDirectory({status:"unavailable"})).toBeNull();expect(parseDirectory({...data,actor:{nome:"Fixture",role:"staff"}})).toBeNull();});
 it("rejects oversize pages",()=>expect(parseDirectory({...data,students:Array.from({length:51},()=>data.students[0])})).toBeNull());
});
