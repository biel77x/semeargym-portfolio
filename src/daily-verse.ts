// Independent, freely translated excerpts; no third-party Bible API needed.
const verses=[
 ["Salmos 118:24","Este é o dia que o Senhor fez; alegremo-nos e exultemos nele."],
 ["Provérbios 16:3","Confie ao Senhor as suas obras, e seus planos serão firmados."],
 ["Filipenses 4:13","Tudo posso naquele que me fortalece."],
 ["Salmos 46:1","Deus é nosso refúgio e nossa força, auxílio presente nas dificuldades."],
 ["Isaías 40:31","Os que esperam no Senhor renovarão as suas forças."],
 ["Colossenses 3:23","Tudo o que fizerem, façam de coração, como para o Senhor."],
 ["Gálatas 6:9","Não nos cansemos de fazer o bem, pois no tempo certo colheremos, se não desanimarmos."],
 ["Josué 1:9","Seja forte e corajoso; não tenha medo, pois o Senhor seu Deus estará com você."],
 ["Salmos 121:2","O meu socorro vem do Senhor, que fez o céu e a terra."],
 ["1 Coríntios 16:14","Que tudo o que vocês fizerem seja feito com amor."],
 ["Provérbios 3:5","Confie no Senhor de todo o seu coração."],
 ["Salmos 37:5","Entregue o seu caminho ao Senhor, confie nele, e ele agirá."],
 ["Romanos 12:12","Alegrem-se na esperança, sejam pacientes na tribulação e perseverem na oração."],
 ["Salmos 23:1","O Senhor é o meu pastor; nada me faltará."],
 ["Mateus 5:16","Que a sua luz brilhe diante das pessoas, para que vejam suas boas obras."],
 ["Hebreus 12:1","Corramos com perseverança a corrida que nos está proposta."],
 ["Salmos 90:17","Que a graça do Senhor esteja sobre nós; confirma a obra de nossas mãos."],
 ["2 Timóteo 1:7","Deus não nos deu espírito de medo, mas de poder, amor e domínio próprio."],
 ["Efésios 4:32","Sejam bondosos e compassivos uns para com os outros."],
 ["Salmos 34:8","Provem e vejam que o Senhor é bom."],
 ["Filipenses 4:6","Não se inquietem por coisa alguma; apresentem a Deus os seus pedidos com gratidão."],
 ["Provérbios 4:23","Acima de tudo, guarde o seu coração, pois dele procedem as fontes da vida."],
 ["Tiago 1:5","Se alguém necessita de sabedoria, peça-a a Deus, que dá generosamente."],
 ["Salmos 31:24","Sejam fortes, e que o coração de vocês tenha coragem, todos os que esperam no Senhor."],
 ["Efésios 6:10","Fortaleçam-se no Senhor e na força do seu poder."],
 ["Romanos 15:13","Que o Deus da esperança os encha de alegria e paz na fé."],
 ["Salmos 119:105","A tua palavra é lâmpada para os meus pés e luz para o meu caminho."],
 ["1 Tessalonicenses 5:18","Em tudo deem graças, pois esta é a vontade de Deus em Cristo Jesus."],
 ["Provérbios 17:22","O coração alegre é um bom remédio."],
 ["Isaías 41:10","Não tema, pois estou com você; eu o fortaleço e o ajudo."],
 ["Salmos 133:1","Como é bom e agradável viverem os irmãos em união."],
] as const;
function recifeDay(date:Date){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
 const val=(key:string)=>Number(parts.find(p=>p.type===key)?.value);
 const day=Math.floor(Date.UTC(val("year"),val("month")-1,val("day"))/86400000);
 return day;
}
const verseAt=(day:number)=>verses[((day%verses.length)+verses.length)%verses.length]!;
export function verseFor(date:Date){return verseAt(recifeDay(date))}
export function verseForStudent(date:Date,student:{id?:string;matricula?:string|null;nome?:string|null}){
 // The same student has the same verse throughout the Recife civil day.
 // Offset by persistent student ID, or matrícula/name when no ID is available.
 // A full daily rotation guarantees change on the next day.
 const key=student.id?.trim()||student.matricula?.trim()||student.nome?.trim().normalize("NFC").toLocaleLowerCase("pt-BR")||"aluno";
 let offset=0;
 for(const c of key)offset=(offset*37+c.codePointAt(0)!)%verses.length;
 return verseAt(recifeDay(date)+offset);
}
