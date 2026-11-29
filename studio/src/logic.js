export function parseSlot(line){const m=/^\[SIGNATURE:\s*([^|\]]+)\s*\|\s*([^\]]+)\]$/i.exec(line.trim());return m?{name:m[1].trim(),role:m[2].trim()}:null;}

export function normalizeImportedText(text){return text.replace(/\[SIGNATURE:[^\]]+\]/gi,marker=>marker.replace(/\s+/g,' '));}

export function extractFields(text){const lines=text.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);const ref=lines.find(v=>/^(reference(?: number)?|ref)\s*:/i.test(v));const date=lines.find(v=>/^(date(?: of issue)?|issue date)\s*:/i.test(v));const subject=lines.find(v=>/^subject\s*:/i.test(v))??lines.find(v=>v.length>=10&&v.length<=160&&/[A-Z]{4}/.test(v)&&v===v.toUpperCase()&&!/^(SKILLFORGE|RC[: ])/.test(v));return{subject:subject?.replace(/^subject\s*:\s*/i,'')||'',reference:ref?.replace(/^[^:]*:\s*/,'')||'',date:date?.replace(/^[^:]*:\s*/,'')||''};}

export function makeBlocks(text,signatures){const lines=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);const out=[];lines.forEach((line,i)=>{const slot=parseSlot(line);for(const s of signatures.filter(s=>s.position==='before:'+i))out.push({kind:'signature',...s});if(slot){const s=signatures.find(s=>s.position==='slot:'+i&&s.name.trim().toLowerCase()===slot.name.toLowerCase());out.push({kind:'signature',name:slot.name,role:slot.role,src:s?.src||'',position:'slot:'+i});}else out.push({kind:'text',text:line});for(const s of signatures.filter(s=>s.position==='after:'+i))out.push({kind:'signature',...s});});signatures.filter(s=>s.position==='end').forEach(s=>out.push({kind:'signature',...s}));return out;}

export function positionOptions(text,name){const lines=text.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);const choices=[{value:'end',label:'End of letter'}];lines.forEach((line,i)=>{const slot=parseSlot(line);if(slot){if(slot.name.toLowerCase()===name.trim().toLowerCase())choices.unshift({value:'slot:'+i,label:'Detected signing line: '+slot.name+' — '+slot.role});return;}const suggested=/^(yours faithfully|yours sincerely|sincerely|regards|yours truly)[,.\s]*$/i.test(line)||line.toLowerCase()===name.trim().toLowerCase();choices.push({value:'before:'+i,label:(suggested?'Suggested · ':'')+'Before '+line.slice(0,90)},{value:'after:'+i,label:(suggested?'Suggested · ':'')+'After '+line.slice(0,90)});});return choices;}

export function canVisitStage(stage,body){return ['import','edit'].includes(stage)||(['sign','export'].includes(stage)&&Boolean(body.trim()));}


export function prepareImport(text){
 const original=String(text).replace(/\[SIGNATURE:[^\]]+\]/gi,m=>m.replace(/\s+/g,' '));
 const lines=original.split(/\r?\n/);const keep=lines.map(()=>true);const removed=[];const meta={subject:'',date:'',reference:''};
 const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.]/g,'').replace(/&/g,'and');
 const brand=s=>/^skillforge digital(?: and company (?:ltd|limited))?$/.test(norm(s));
 const companyPart=s=>/^and company (?:ltd|limited)$/.test(norm(s));
 const registration=s=>/^rc\s*:\s*9284189(?:\s*\|\s*private company limited by shares)?$/.test(norm(s));
 const address=s=>/^(?:registered office:\s*)?18,\s*fiyinfoluwa crescent,\s*mowe,\s*ogun state,\s*nigeria$/.test(norm(s));
 const contact=s=>/^info@skillforgedigitalcomng\s*[·|]\s*(?:www\.)?skillforgedigitalcomng$/.test(norm(s));
 const nonblank=lines.map((s,i)=>({s,i})).filter(v=>v.s.trim());
 const remove=(i,reason)=>{if(keep[i]){keep[i]=false;removed.push({text:lines[i].trim(),reason});}};
 // Strip only a confirmed, matching company header at the start, never body references.
 if(nonblank.length&&brand(nonblank[0].s)){
  let n=1;
  if(companyPart(nonblank[n]?.s||''))n++;
  const confirmed=registration(nonblank[n]?.s||'');
  if(confirmed){n++;if(address(nonblank[n]?.s||''))n++;nonblank.slice(0,n).forEach(v=>remove(v.i,'Existing Skillforge header'));}
 }
 // Only remove a known footer as a pair at the very end; never remove an address in body.
 const tail=nonblank.slice(-2);
 if(tail.length===2&&address(tail[0].s)&&contact(tail[1].s)){tail.forEach(v=>remove(v.i,'Existing Skillforge footer'));}
 // Extract explicit document metadata only in the opening region. Never infer or remove
 // effective dates, certification dates, or dates embedded in legal paragraphs.
 const head=nonblank.filter(v=>keep[v.i]);
 let cursor=0;
 for(;cursor<Math.min(head.length,4);cursor++){
  const v=head[cursor],m=/^(subject|reference(?: number)?|ref|date(?: of issue)?|issue date)\s*:\s*(.+)$/i.exec(v.s.trim());
  if(!m)break;
  const key=/^subject/i.test(m[1])?'subject':/^ref/i.test(m[1])?'reference':'date';
  if(meta[key])break;
  meta[key]=m[2].trim();remove(v.i,'Moved to '+key+' field');
 }
 // Recognize this document family only when heading is unambiguous, preserving content verbatim.
 if(!meta.subject){
  const first=head[cursor],second=head[cursor+1];
  if(first&&/^written board resolution for opening a corporate(?: bank account)?$/i.test(first.s.trim())){
   if(/bank account$/i.test(first.s.trim())){meta.subject=first.s.trim();remove(first.i,'Moved to subject field');}
   else if(second&&/^bank account$/i.test(second.s.trim())){meta.subject=first.s.trim()+' '+second.s.trim();remove(first.i,'Moved to subject field');remove(second.i,'Moved to subject field');}
  }
 }
 const body=lines.filter((_,i)=>keep[i]).join('\n').trim();
 // If everything was recognized, don't leave the user with an empty document.
 return body?{body,meta,removed,original}:{body:original,meta:{subject:'',date:'',reference:''},removed:[],original};
}
