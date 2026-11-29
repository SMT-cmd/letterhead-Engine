export async function downloadWord(meta,blocks,logo){
const {Document,Packer,Paragraph,TextRun,ImageRun,Header,Footer,AlignmentType}=await import('docx');
const img=async(src,type,width,height)=>new ImageRun({type,data:new Uint8Array(await (await fetch(src)).arrayBuffer()),transformation:{width,height}});
const children=[];
if(meta.reference)children.push(new Paragraph('Reference: '+meta.reference));
if(meta.date)children.push(new Paragraph('Date: '+meta.date));
if(meta.subject)children.push(new Paragraph({children:[new TextRun({text:meta.subject,bold:true,size:28,color:'0A192F'})],spacing:{after:220}}));
for(const b of blocks){if(b.kind==='text'){children.push(new Paragraph({text:b.text,spacing:{after:140}}));continue;}children.push(new Paragraph({keepNext:true,children:b.src?[await img(b.src,'png',130,60)]:[new TextRun('____________________________')]}),new Paragraph({keepNext:true,children:[new TextRun({text:b.name,bold:true})]}),new Paragraph(b.role||''));}
const header=new Header({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[await img(logo,'jpg',70,70)]}),new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:'Skillforge Digital & Company Limited',bold:true,color:'020C1B',size:32})]}),new Paragraph({alignment:AlignmentType.CENTER,text:'RC: 9284189 | Private Company Limited by Shares'})]});
const footer=new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,text:'18, Fiyinfoluwa Crescent, Mowe, Ogun State, Nigeria | skillforgedigital.com.ng'})]});
const doc=new Document({sections:[{headers:{default:header},footers:{default:footer},properties:{page:{size:{width:11906,height:16838},margin:{top:2300,bottom:1300,left:1000,right:1000}}},children}]});
const blob=await Packer.toBlob(doc);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(meta.subject||'Skillforge-document').replace(/[^a-z0-9]+/gi,'-')+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}