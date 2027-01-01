
/* Shared offline lesson notebook; existing course note identifiers retained. */
function atlasNotebook(){
 if(typeof pages==='undefined'||typeof S==='undefined'||!document.getElementById('notesTab'))return;
 const button=document.getElementById('notesTab');
 button.textContent='▤';button.setAttribute('aria-label','Open notebook');button.title='Open lesson notebook';
 function openNotebookPanel(){let index=idx;let p=pages[index];if(!p)return;let val=String(S.notes[p.id]||'');modal('Explorer’s notebook',`<section class="notebookPanel"><small>${esc(p.title)} · saved with this expedition</small><div class="noteToolsEl"></div><div id="noteEditor" contenteditable="true" role="textbox" aria-label="Lesson notes" aria-multiline="true"></div><small id="noteStatusEl">Saved on this device as you type.</small><div class="row"><button id="noteCopy" title="Copy notes" aria-label="Copy notes">▢</button><button id="noteExport" title="Export notes" aria-label="Export notes">⇩</button><button id="noteClose" class="primary">Done</button></div><details><summary>All notes in this edition</summary><input id="noteSearch" type="search" placeholder="Search notes"><div class="noteListEl" id="noteListEl"></div></details></section>`);
 const tools=[['bold','B','Bold'],['italic','I','Italic'],['underline','U','Underline'],['hiliteColor','▰','Highlight'],['heading','H','Heading'],['insertUnorderedList','•','Bulleted list'],['insertOrderedList','1.','Numbered list'],['check','☐','Checklist'],['quote','❝','Quotation'],['question','?','Revision question'],['undo','↶','Undo'],['redo','↷','Redo'],['removeFormat','Tx','Clear formatting']];
 const editor=document.getElementById('noteEditor'),toolbar=document.querySelector('.noteToolsEl');
 toolbar.innerHTML=tools.map(([id,sym,label])=>'<button data-format="'+id+'" title="'+label+'" aria-label="'+label+'">'+sym+'</button>').join('');
 editor.style.cssText='background:var(--panel,#172238);color:inherit;min-height:145px;max-height:38svh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid currentColor;border-radius:14px;padding:14px;line-height:1.6';
 const inline=t=>esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*\n]+)\*/g,'<i>$1</i>').replace(/==(.+?)==/g,'<mark>$1</mark>').replace(/&lt;u&gt;(.+?)&lt;\/u&gt;/g,'<u>$1</u>');
 let group='';
 for(const line of val.split('\n')){
  const prefix=line.match(/^(## |\d+\. |- |> )/)?.[0]||'',list=prefix==='- '?'ul':/^\d/.test(prefix)?'ol':'';
  if(list&&group!==list)editor.append(document.createElement(list));
  const block=document.createElement(list?'li':prefix==='## '?'h2':prefix==='> '?'blockquote':'div');
  block.innerHTML=inline(line.slice(prefix.length))||'<br>';
  (list?editor.lastChild:editor).append(block);group=list
 }
 function serial(n){
  if(n.nodeType===3)return n.data;
  const parts=[...n.childNodes].map(serial).join(''),tag=n.tagName;
  if(tag==='BR')return n.parentNode.childNodes.length===1?'':'\n';
  if(!parts&&tag!=='DIV'&&tag!=='P')return '';
  if(tag==='LI')return (n.parentNode.tagName==='OL'?(1+[...n.parentNode.children].indexOf(n))+'. ':'- ')+parts.trimEnd()+'\n';
  if(tag==='DIV'||tag==='P'||tag==='H2'||tag==='BLOCKQUOTE')return (tag==='H2'?'## ':tag==='BLOCKQUOTE'?'> ':'')+parts.replace(/\n$/,'')+'\n';
  if(tag==='U')return '<u>'+parts+'</u>';
  const mark=({STRONG:'**',B:'**',I:'*',EM:'*',MARK:'=='})[tag]||(n.style?.backgroundColor?'==':'');
  return mark+parts+mark
 }
 let timer,dirty=false;
 function persist(){clearTimeout(timer);if(!dirty)return;dirty=false;save('note');const s=document.getElementById('noteStatusEl');if(s)s.textContent='✓ Saved automatically'}
 function refresh(){
  toolbar.querySelectorAll('button').forEach(b=>{
   const k=b.dataset.format,yes=['bold','italic','underline','insertOrderedList','insertUnorderedList'].includes(k)&&document.queryCommandState(k);
   b.style.boxShadow=yes?'inset 0 0 0 2px currentColor':'none';b.setAttribute('aria-pressed',String(yes))
  })
 }
 editor.oninput=()=>{dirty=true;S.notes[p.id]=[...editor.childNodes].map(serial).join('').replace(/\n$/,'');clearTimeout(timer);timer=setTimeout(persist,300);refresh()};
 editor.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
 editor.ondrop=e=>e.preventDefault();editor.onkeyup=editor.onmouseup=refresh;
 document.getElementById('dialog').addEventListener('close',persist,{once:true});
 toolbar.onmousedown=e=>e.preventDefault();
 toolbar.onclick=e=>{
  const k=e.target.dataset.format;if(!k)return;
  editor.focus();const run=(key,value)=>document.execCommand(key,false,value);
  if(k==='heading'||k==='quote')run('formatBlock',k==='heading'?'h2':'blockquote');
  else if(k==='check'||k==='question')run('insertText',k==='check'?'☐ ':'Q: '+getSelection().toString()+'\nA: ');
  else if(k==='hiliteColor'){run(k,'#ffde83');run('foreColor','#172238')}
  else run(k);
  refresh();persist()
 };
 document.getElementById('noteClose').onclick=()=>{document.getElementById('dialog').close()};
 document.getElementById('noteCopy').onclick=()=>{editor.focus();getSelection().selectAllChildren(editor);try{document.execCommand('copy')}catch{}};
 document.getElementById('noteExport').onclick=()=>{persist();let text=pages.filter(p=>S.notes[p.id]?.trim()).map(p=>'## '+p.title+'\n\n'+S.notes[p.id]).join('\n\n'),url=URL.createObjectURL(new Blob([text],{type:'text/markdown'})),a=document.createElement('a');a.href=url;a.download='Expedition-notebook.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 function list(){let query=document.getElementById('noteSearch').value.toLowerCase(),target=document.getElementById('noteListEl');target.innerHTML=pages.map((p,i)=>({p,i})).filter(({p})=>S.notes[p.id]?.trim()&&(p.title+' '+S.notes[p.id]).toLowerCase().includes(query)).map(({p,i})=>`<button data-notevisit="${i}">${esc(p.title)}</button>`).join('')||'<small>No matching notes yet.</small>';target.querySelectorAll('[data-notevisit]').forEach(b=>b.onclick=()=>{persist();document.getElementById('dialog').close();go('lesson',+b.dataset.notevisit,false);openNotebookPanel()})}
 document.getElementById('noteSearch').oninput=list;list()
 }
 button.onclick=openNotebookPanel;
}
window.AtlasNotebook=atlasNotebook;atlasNotebook();
