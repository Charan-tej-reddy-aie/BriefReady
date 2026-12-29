import React, {useState, useMemo, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const EXAMPLES = [
 {name:'Website scope', text:'Need a modern website with Home, About and Contact pages. Client provides copy. Launch by 20 Jan. No payment integration.'},
 {name:'Conditional feature', text:'Build a site with a menu and contact form. If budget allows, add bookings. No payments. Launch soon.'},
 {name:'Conflicting requirements', text:'Build a mobile app with login. No login. Budget INR 20,000. Budget INR 40,000. Deliver by January 20, 2027.'}
];
const label={confirmed:'Confirmed wording',unclear:'Needs clarification',missing:'Missing decision'};
const statusMeta={confirmed:'Explicit in the original request',unclear:'Not yet a commitment',missing:'Not found in the original'};
const fieldLabels={Scope:'Project scope',Deliverables:'Deliverables',Features:'Features',Timeline:'Timeline',Budget:'Budget',Design:'Design',Ownership:'Ownership',Technology:'Technology',Acceptance:'Acceptance',Deployment:'Deployment',Constraints:'Constraints',Audience:'Audience'};
function App(){
 const [draft,setDraft]=useState(''),[result,setResult]=useState(null),[items,setItems]=useState([]),[active,setActive]=useState(null),[tab,setTab]=useState('all'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[toast,setToast]=useState(''),[checked,setChecked]=useState({}),[showBrief,setShowBrief]=useState(false),[exportEdit,setExportEdit]=useState(null);
 const toastTimer=useRef(null);
 const counts=useMemo(()=>items.reduce((a,x)=>(a[x.status]++,a),{confirmed:0,unclear:0,missing:0}),[items]);
 const selected=items.find(x=>x.id===active);
 const changed=result && draft!==result.source;
 const visible=items.filter(x=>tab==='all'||x.status===tab);
 const questions=useMemo(()=>{
   let seen=new Set();return items.filter(x=>x.status!=='confirmed'&&x.question?.trim()).sort((a,b)=>b.priority-a.priority).filter(x=>{
     let key=x.question.trim().toLowerCase();if(seen.has(key))return false;seen.add(key);return true;
   });
 },[items]);
 const deliverables=items.filter(x=>x.status==='confirmed'&&!x.exclusion&&['Scope','Deliverables','Features','Ownership','Deployment'].includes(x.field));
 const exclusions=items.filter(x=>x.status==='confirmed'&&x.exclusion);
 const lines=useMemo(()=>{
   if(!result)return '';
   let rows=['PROJECT BRIEF — DRAFT FOR CLIENT REVIEW','Original request: '+result.source,''];
   for(const s of ['confirmed','unclear','missing']){
     rows.push(label[s].toUpperCase());
     for(const x of items.filter(y=>y.status===s))rows.push('- '+fieldLabels[x.field]+': '+x.value+(x.exclusion?' [exclusion]':'')+(x.edited?' [user edited; verify]':'')+(x.source_quote?' | Original evidence: “'+x.source_quote+'”':''));
     if(!items.some(x=>x.status===s))rows.push('- None identified');
     rows.push('');
   }
   rows.push('DELIVERABLES CHECKLIST'); deliverables.forEach(x=>rows.push((checked[x.id]?'[x] ':'[ ] ')+x.value+(x.edited?' [user edited]':'')));
   if(!deliverables.length)rows.push('To be confirmed.');
   rows.push('','EXPLICIT EXCLUSIONS'); exclusions.forEach(x=>rows.push('- '+x.value+(x.edited?' [user edited]':'')));
   if(!exclusions.length)rows.push('None identified; confirm with client.');
   rows.push('','CLIENT QUESTIONS');questions.forEach(x=>rows.push('- '+(x.priority===3?'[High] ':x.priority===2?'[Medium] ':'[Low] ')+x.question));
   if(!questions.length)rows.push('No unresolved questions currently listed. Human review is still required.');
   rows.push('','Draft only; original statements are not verified facts or a contract.');
   return rows.join('\n')
 },[result,items,checked,questions]);
 const notify=(msg)=>{setToast(msg);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3200)};
 const update=(id,patch)=>{setItems(old=>old.map(x=>x.id===id?{...x,...patch,edited:true}:x));setExportEdit(null)};
 async function run(){
   if(!draft.trim()){setError('Paste a request or try an example.');return}
   setBusy(true);setError('');
   try{const res=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:draft})});
     if(!res.ok){let detail=await res.json().catch(()=>({}));throw Error(typeof detail.detail==='string'?detail.detail:'Could not analyze the request. Check the length or try again.')}
     let data=await res.json();setResult(data);setItems(data.items.map(x=>({...x,originalStatus:x.status,edited:false})));setChecked({});setActive(null);setTab('all');setExportEdit(null);setShowBrief(false);
   }catch(e){setError(e.message||'Connection failed. Try again.')}finally{setBusy(false)}
 }
 function reset(){setDraft('');setResult(null);setItems([]);setActive(null);setChecked({});setError('');setExportEdit(null);setShowBrief(false)}
 async function copy(text,name){
   try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else{let el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.appendChild(el);el.select();if(!document.execCommand('copy'))throw Error();el.remove()}notify(name+' copied')}
   catch{notify('Clipboard blocked. Open the brief and copy the text manually.');setShowBrief(true)}
 }
 const showEvidence=()=>{
   if(!result)return null;
   const chars=Array.from(result.source);
   if(selected?.source_start!=null)return <>{chars.slice(0,selected.source_start).join('')}<mark>{chars.slice(selected.source_start,selected.source_end).join('')}</mark>{chars.slice(selected.source_end).join('')}</>;
   return result.source
 };
 return <div className="app">
   <header className="topbar"><a className="brand" href="/" aria-label="BriefReady home"><span className="logo">B<span>.</span></span><span>BriefReady<span className="brandTag">Evidence-first review</span></span></a><div className="pill"><span className="dot"></span> No model calls · No login</div></header>
   <main className="main">
     <div className="intro"><div><div className="eyebrow">PROJECT SCOPE WORKSPACE</div><h1>Make the brief clear<span>.</span></h1><p>Turn a vague project request into an editable, traceable brief.<br className="desktop"/> Confirm what is written, clarify uncertainty, and never assume missing scope.</p></div><div className="stepbox"><b>01</b> Paste <span>→</span><b>02</b> Review <span>→</span><b>03</b> Copy</div></div>
     <div className="workspace">
       <section className="source panel">
         <div className="panelHead"><div><div className="eyebrow">STEP 01</div><h2>Original request</h2></div><button className="link" onClick={reset}>Clear</button></div>
         <label className="srOnly" htmlFor="request">Client project request</label>
         <textarea id="request" className="input" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Paste your client’s email, chat message, or project request here…" maxLength={12000}/>
         <div className="inputMeta"><span>Plain text only</span><span>{draft.length.toLocaleString()} / 12,000</span></div>
         <div className="examples"><span>Try an example</span>{EXAMPLES.map(x=><button key={x.name} onClick={()=>{setDraft(x.text);setError('')}} className="chip">{x.name}</button>)}</div>
         <button className="primary analyze" onClick={run} disabled={busy||!draft.trim()}>{busy?'Analyzing…':'Analyze request'}<span>{busy?'':'→'}</span></button>
         {error&&<p className="error" role="alert">{error}</p>}
         {changed&&<p className="notice">Input changed. Analyze again to update the evidence and draft.</p>}
         <div className="privacy">🔒 Text is processed by the server for this session only. No client text is sent to a model provider. Avoid sensitive data.</div>
         {result&&<div className="evidence"><div className="eyebrow">SOURCE SNAPSHOT</div><h3>Original evidence</h3><p className="sub">Select a review card to highlight its exact source wording.</p><div className="quoteView" aria-label="Source evidence">{showEvidence()}</div>{selected?.status==='missing'&&!selected.source_quote&&<p className="notice">No quote exists for a missing decision.</p>}</div>}
       </section>
       <section className="review panel">
         <div className="panelHead"><div><div className="eyebrow">STEP 02</div><h2>Review the brief</h2></div>{result&&<button className="secondary" onClick={()=>{setShowBrief(true);setExportEdit(null)}}>Preview brief</button>}</div>
         {!result?<div className="empty"><div className="emptyIcon">≡<span>✓</span></div><h3>Your draft will appear here</h3><p>Paste a request or choose an example, then analyze. Each finding will be connected to its source.</p><div className="emptyStatuses"><span className="badge confirmed">Confirmed</span><span className="badge unclear">Unclear</span><span className="badge missing">Missing</span></div></div>:<>
         <div className="stats">{['confirmed','unclear','missing'].map(s=><button className={'stat '+s+(tab===s?' current':'')} key={s} onClick={()=>setTab(tab===s?'all':s)}><strong>{counts[s]}</strong><span>{label[s]}</span></button>)}</div>
         <div className="filterbar"><div role="group" aria-label="Filter review items">{['all','confirmed','unclear','missing'].map(s=><button key={s} className={'filter '+(tab===s?'active':'')} aria-pressed={tab===s} onClick={()=>setTab(s)}>{s==='all'?'All':s.charAt(0).toUpperCase()+s.slice(1)}</button>)}</div><span>{visible.length} item{visible.length!==1?'s':''}</span></div>
         <div className="cards">{visible.length===0?<p className="sub">No items for this status.</p>:visible.map(x=><article className={'card '+(active===x.id?'selected':'')} key={x.id}>
           <div className="cardTop"><strong>{fieldLabels[x.field]}</strong><span className={'badge '+x.status}>{x.edited&&x.status==="confirmed"?"User confirmed":label[x.status]}</span>{x.exclusion&&<span className="exclude">EXCLUSION</span>}{x.edited&&<span className="edited">USER EDITED</span>}</div>
           <label className="srOnly" htmlFor={'v'+x.id}>Edit {fieldLabels[x.field]} value</label><textarea id={'v'+x.id} rows={Math.min(4,Math.max(1,Math.ceil(x.value.length/76)))} value={x.value} onChange={e=>update(x.id,{value:e.target.value})} className="value"/>
           <p className="reason">{x.explanation}</p>
           {x.source_quote?<button className="sourceButton" aria-label={'Highlight source for '+fieldLabels[x.field]} onClick={()=>setActive(x.id)}>“{x.source_quote}” <span>↗</span></button>:<div className="noQuote">No matching source phrase</div>}
           <div className="editrow"><label>Review status <select aria-label={'Review status for '+x.field} value={x.status} onChange={e=>update(x.id,{status:e.target.value})}><option value="confirmed">Confirmed</option><option value="unclear">Unclear</option><option value="missing">Missing</option></select></label><span>{x.edited?'User review, not original evidence':statusMeta[x.status]}</span></div>
           {x.status!=='confirmed'&&<label className="qedit">Client question<textarea rows={2} value={x.question||''} placeholder="Write a question for the client" onChange={e=>update(x.id,{question:e.target.value})}/></label>}
         </article>)}</div>
         </>}
       </section>
     </div>
     {result&&<section className="outcomes panel"><div className="panelHead"><div><div className="eyebrow">STEP 03</div><h2>Clarify and export</h2></div><button className="primary" onClick={()=>copy(exportEdit??lines,'Brief')}>Copy full brief <span>↗</span></button></div>
       <div className="outGrid"><div><div className="outHead"><h3>Deliverables checklist</h3><button className="link" onClick={()=>copy(deliverables.map(x=>(checked[x.id]?'[x] ':'[ ] ')+x.value).join('\n')||'To be confirmed.','Checklist')}>Copy</button></div>
         {deliverables.length?deliverables.map(x=><label key={x.id} className="check"><input type="checkbox" checked={!!checked[x.id]} onChange={e=>{setChecked(c=>({...c,[x.id]:e.target.checked}));setExportEdit(null)}}/><span>{x.value}{x.edited&&<small> · edited</small>}</span></label>):<p className="sub">No explicit deliverables identified.</p>}
         <h3 className="excludeHead">Explicit exclusions</h3>{exclusions.length?exclusions.map(x=><div className="excluded" key={x.id}>{x.value}</div>):<p className="sub">None identified; confirm with the client.</p>}
       </div><div><div className="outHead"><h3>Questions to ask the client</h3><button className="link" onClick={()=>copy(questions.map(x=>'- '+x.question).join('\n')||'No questions currently listed.','Questions')}>Copy</button></div>
         {questions.length?questions.map(x=><div className="question" key={x.id}><span className={'priority p'+x.priority}>{x.priority===3?'High':x.priority===2?'Medium':'Low'}</span><span>{x.question}</span></div>):<p className="sub">No unresolved questions currently listed.</p>}
       </div></div>
       <p className="disclaimer">A draft, not a contract. Confirm the final scope with the client. User edits are marked separately from the original wording; reviewing a statement is not verification of its truth.</p>
     </section>}
     {showBrief&&result&&<section className="panel export"><div className="panelHead"><div><div className="eyebrow">EXPORT PREVIEW</div><h2>Editable brief</h2></div><div className="actions"><button className="secondary" onClick={()=>{setExportEdit(null);notify('Regenerated from current cards')}}>Reset to review</button><button className="primary" onClick={()=>copy(exportEdit??lines,'Brief')}>Copy brief</button><button className="link" onClick={()=>setShowBrief(false)}>Close</button></div></div><textarea className="briefText" rows="18" aria-label="Editable export brief" value={exportEdit??lines} onChange={e=>setExportEdit(e.target.value)}/><p className="sub">Edits here affect only the export text, not the evidence cards.</p></section>}
   </main><footer><span>BriefReady · Round 2 MVP</span><span>Rule-based NLP · Evidence spans · Human review</span></footer>{toast&&<div className="toast" role="status">{toast}</div>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
