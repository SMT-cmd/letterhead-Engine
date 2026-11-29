import React,{useState,useRef,useMemo,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {extractFields,makeBlocks,positionOptions,normalizeImportedText,canVisitStage,prepareImport} from './logic.js';
import {readDocument,readSignature} from './import.js';
import {downloadWord} from './export.js';
import './style.css';
const logo=import.meta.env.BASE_URL+'brand-logo.jpg';
const example='Proposed resolution for consideration and adoption by the Board of Directors.\n1. A corporate business bank account be opened in the registered name of SKILLFORGE DIGITAL AND COMPANY LTD with the selected financial institution.\n2. Alonge Oluwatimilehin Joseph, a registered Director, be appointed as the sole authorized signatory, subject to valid board approval.\n3. The account shall be operated in accordance with applicable regulations and the approved banking mandate.\nDate of adoption: ____________________\nFinancial institution: ____________________\nCertification following valid board approval\n[SIGNATURE: Alonge Oluwatimilehin Joseph | Director]';
const steps=[['import','Upload'],['edit','Edit'],['sign','Sign'],['export','Export']];
function StepIcon({id}){const shapes={import:<><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/></>,edit:<><path d="m14 5 5 5M4 20l4-1 13-13-4-4L4 15z"/></>,sign:<><path d="m12 19 7-7 2 2-7 7h-2z"/><path d="M3 15c2-6 4-8 5-5s-3 8-1 8c1 0 3-3 5-3"/></>,export:<><path d="M12 3v13m-5-5 5 5 5-5"/><path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></>};return <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[id]}</svg>;}
function App(){
 const [body,setBody]=useState(''),[meta,setMeta]=useState({subject:'',date:'',reference:''}),[signatures,setSignatures]=useState([]),[candidate,setCandidate]=useState(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[filename,setFilename]=useState(''),[reviewed,setReviewed]=useState(false),[stage,setStage]=useState('import'),[importReview,setImportReview]=useState(null);
 const importRef=useRef(),signatureRef=useRef(),requestedSlot=useRef(null),dialogRef=useRef(null);
 const blocks=useMemo(()=>makeBlocks(body,signatures),[body,signatures]);
 const opts=useMemo(()=>candidate?positionOptions(body,candidate.name).filter(o=>!o.value.startsWith('slot:')||!signatures.some(s=>s.position===o.value)):[],[body,candidate,signatures]);
 useEffect(()=>{if(candidate&&dialogRef.current&&!dialogRef.current.open)dialogRef.current.showModal();},[candidate]);
 function changeBody(value){setBody(value);setSignatures([]);setCandidate(null);setReviewed(false);}
 function changeMeta(key,value){setMeta(m=>({...m,[key]:value}));setSignatures([]);setCandidate(null);setReviewed(false);}
 async function load(file){if(!file||busy)return;if(body.trim()&&!window.confirm('Replace the current letter and its signature placements?'))return;setBusy(true);setNotice('Reading '+file.name);try{const text=await readDocument(file,setNotice);if(!text.trim())throw Error('No text detected. Try a clearer scan.');const prepared=prepareImport(text);changeBody(prepared.body);setMeta(prepared.meta);setImportReview(prepared.removed.length?prepared:null);setFilename(file.name);setStage('edit');setNotice('Document imported. Check the text before continuing.');}catch(e){setNotice(e.message);}finally{setBusy(false);if(importRef.current)importRef.current.value='';}}
 async function addImage(file){const slot=requestedSlot.current;requestedSlot.current=null;if(!file)return;setNotice('');try{const src=await readSignature(file);setCandidate({id:crypto.randomUUID(),src,name:slot?.name||'',role:slot?.role||'Director',position:slot?.position||'',authorized:false});}catch(e){setNotice(e.message);}finally{if(signatureRef.current)signatureRef.current.value='';}}
 function apply(){if(!candidate?.authorized||!candidate.name.trim()||!opts.some(o=>o.value===candidate.position))return;setSignatures(s=>[...s,{...candidate,name:candidate.name.trim()}]);setCandidate(null);setReviewed(false);setStage('sign');setNotice('Signature added. Add another or continue to preview.');}
 function clear(){if(!window.confirm('Clear the current document and all signature images?'))return;setImportReview(null);changeBody('');setMeta({subject:'',date:'',reference:''});setFilename('');setNotice('');setStage('import');}
 async function word(){setBusy(true);try{await downloadWord(meta,blocks,logo);}catch(e){setNotice('Word export failed: '+e.message);}finally{setBusy(false);}}
 const canExport=Boolean(body.trim()&&reviewed&&!busy);
 const hasBody=Boolean(body.trim());
 const slots=blocks.filter(b=>b.kind==='signature'&&b.position?.startsWith('slot:'));
 function go(next){if(busy||!canVisitStage(next,body))return;setStage(next);setNotice('');window.scrollTo({top:0,behavior:'instant'});}
 function chooseSignature(slot=null){requestedSlot.current=slot;signatureRef.current?.click();}
 function loadExample(){if(body.trim()&&!window.confirm('Replace this letter?'))return;setImportReview(null);changeBody(example);setMeta({subject:'Proposed board resolution for opening a corporate bank account',reference:'',date:''});setFilename('');go('edit');}
 return <>
 <header className="topbar"><div className="identity"><img src={logo} alt="Skillforge logo"/><div><strong>Document Studio</strong><span>Skillforge Digital</span></div></div><button className="secondary" onClick={clear} disabled={busy}>New</button></header>
 <main className="workspace">
 <input ref={importRef} type="file" accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,.bmp" hidden onChange={e=>load(e.target.files[0])}/>
 <input ref={signatureRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>addImage(e.target.files[0])}/>
 <div className={'studio-layout stage-'+stage}>
 <section className="stage-panel" aria-label={steps.find(s=>s[0]===stage)?.[1]}>
 <div className="step-kicker">Step {steps.findIndex(s=>s[0]===stage)+1} of 4</div>
 {stage==='import'&&<><h1>Start a document</h1><p className="lead">Upload a letter to use your official letterhead.</p>
 <button className="drop" disabled={busy} onClick={()=>importRef.current.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0]);}}><StepIcon id="import"/><strong>{busy?'Reading document…':'Choose a file'}</strong><span>PDF, Word, image or text · up to 25 MB</span></button>
 {filename&&<p className="file-name">{filename}</p>}
 <button className="secondary wide" disabled={busy} onClick={()=>go('edit')}>Write or paste a letter</button>
 <button className="link" disabled={busy} onClick={loadExample}>Use board resolution example</button>
 <p className="hint">Your files are processed in your browser. Scans may need correction.</p></>}
 {stage==='edit'&&<><h1>Edit your letter</h1><p className="lead">Check the text and make any corrections.</p>
 {importReview&&<details className="import-review"><summary>Import cleanup · {importReview.removed.length} lines separated</summary><p className="hint">Recognized branding is replaced by your letterhead. Review the original lines below.</p><ul>{importReview.removed.map((r,i)=><li key={i}><strong>{r.reason}</strong><span>{r.text}</span></li>)}</ul><button className="secondary wide" onClick={()=>{if(!window.confirm("Restore the original extracted text? This replaces your edits and clears placed signatures."))return;changeBody(importReview.original);setMeta({subject:"",date:"",reference:""});setImportReview(null);}}>Restore original text</button></details>}
 <label>Subject<input value={meta.subject} onChange={e=>changeMeta('subject',e.target.value)} placeholder="Letter subject"/></label>
 <div className="two"><label>Reference<input value={meta.reference} onChange={e=>changeMeta('reference',e.target.value)} placeholder="Optional"/></label><label>Date<input value={meta.date} onChange={e=>changeMeta('date',e.target.value)} placeholder="Issue date"/></label></div>
 <label>Letter<textarea value={body} onChange={e=>changeBody(e.target.value)} rows={12} placeholder="Paste or type your letter."/></label>
 {signatures.length>0&&<p className="hint">Editing the letter clears signatures for a fresh review.</p>}
 <button className="wide" disabled={!hasBody||busy} onClick={()=>go('sign')}>Continue to signatures</button></>}
 {stage==='sign'&&<><h1>Add signatures</h1><p className="lead">Choose where each authorized signature should appear.</p>
 {slots.length>0&&<div className="signing-slots">{slots.map(s=><div className="signing-row" key={s.position}><div><strong>{s.name}</strong><small>{s.role} · {s.src?'Added':'Unsigned'}</small></div>{!s.src&&<button className="secondary" disabled={busy} onClick={()=>chooseSignature(s)}>Sign here</button>}</div>)}</div>}
 <button className="wide" disabled={!hasBody||busy} onClick={()=>chooseSignature()}>Upload signature</button>
 {signatures.map(s=><div className="siglist" key={s.id}><img src={s.src} alt=""/><span>{s.name}<small>{s.role}</small></span><button className="link" onClick={()=>{setSignatures(list=>list.filter(v=>v.id!==s.id));setReviewed(false);}}>Remove</button></div>)}
 <button className="secondary wide" disabled={!hasBody||busy} onClick={()=>go('export')}>{signatures.length?'Preview & export':'Continue unsigned'}</button>
 <p className="hint">Only use signatures authorized for this specific document.</p></>}
 {stage==='export'&&<><h1>Preview & export</h1><p className="lead">Check the letterhead, content and signature positions.</p>
 <label className="check"><input type="checkbox" checked={reviewed} disabled={!hasBody||busy} onChange={e=>setReviewed(e.target.checked)}/>I have reviewed the entire document.</label>
 <button className="wide" disabled={!canExport} onClick={()=>window.print()}>Save PDF</button>
 <button className="secondary wide" disabled={!canExport} onClick={word}>Download Word</button>
 <p className="hint">In the print dialog, choose Save as PDF and A4. Enable background graphics for the full letterhead.</p></>}
 <p role="status" className="notice">{notice}</p></section>
 <section className="preview-panel" aria-label="Letterhead preview"><div className="section-head"><h2>Document preview</h2><span>A4</span></div><article className="paper" id="print-document"><table className="print-layout"><thead><tr><td><div className="letterhead"><img src={logo} alt="Skillforge logo"/><div><strong>Skillforge Digital</strong><span>&amp; Company Limited</span><small>RC: 9284189 · Private Company Limited by Shares</small></div></div></td></tr></thead><tbody><tr><td><div className="letter-body"><div className="watermark" aria-hidden="true">SKILLFORGE</div><div className="metadata"><span>{meta.reference&&'REF: '+meta.reference}</span><span>{meta.date}</span></div>{meta.subject&&<h2>{meta.subject}</h2>}{!body.trim()&&<p className="placeholder">Your letter will appear here.</p>}{blocks.map((b,i)=>b.kind==='text'?<p key={i}>{b.text}</p>:<div key={i} className="sign-block">{b.src?<img src={b.src} alt={'Signature of '+b.name}/>:<div className="sign-line">{b.position&&<button type="button" className="slot-button" disabled={busy} onClick={()=>{requestedSlot.current=b;signatureRef.current.click();}}>Add signature here</button>}</div>}<strong>{b.name}</strong><span>{b.role}</span></div>)}</div></td></tr></tbody><tfoot><tr><td><footer className="letter-footer"><div>18, Fiyinfoluwa Crescent, Mowe, Ogun State, Nigeria</div><div>info@skillforgedigital.com.ng · www.skillforgedigital.com.ng</div></footer></td></tr></tfoot></table></article></section>
 </div></main>
 <nav className="bottom-nav" aria-label="Document steps"><div className="nav-inner">{steps.map(([id,label])=><button key={id} type="button" aria-current={stage===id?'step':undefined} disabled={busy||!canVisitStage(id,body)} onClick={()=>go(id)}><StepIcon id={id}/><span>{label}</span></button>)}</div></nav>
 {candidate&&<dialog ref={dialogRef} className="modal placement-native" aria-label="Choose signature placement" onCancel={e=>{e.preventDefault();setCandidate(null);}}><h2>Place your signature</h2><img className="signature-preview" src={candidate.src} alt="Uploaded signature"/><button className="link" onClick={()=>setCandidate(c=>({...c,name:'Alonge Oluwatimilehin Joseph',role:'Director',position:''}))}>Use my director details</button><label>Signer name<input autoFocus value={candidate.name} onChange={e=>setCandidate(c=>({...c,name:e.target.value,position:'',authorized:false}))}/></label><label>Designation<input value={candidate.role} onChange={e=>setCandidate(c=>({...c,role:e.target.value,authorized:false}))}/></label><label>Signature position<select value={candidate.position} onChange={e=>setCandidate(c=>({...c,position:e.target.value,authorized:false}))}><option value="">Choose position</option>{opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label><label className="check"><input type="checkbox" checked={candidate.authorized} onChange={e=>setCandidate(c=>({...c,authorized:e.target.checked}))}/>I am authorized to use this signature on this exact document.</label><div className="export"><button className="secondary" onClick={()=>setCandidate(null)}>Leave unsigned</button><button disabled={!candidate.authorized||!candidate.name.trim()||!candidate.position} onClick={apply}>Apply signature</button></div></dialog>}</>;
}
createRoot(document.getElementById('root')).render(<App/>);
