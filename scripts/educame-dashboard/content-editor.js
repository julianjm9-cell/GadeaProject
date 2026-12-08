// Contenido: apps a la izquierda, piezas de la app y editor de la pieza elegida (#contenido/{id}).
// Las correcciones guardan borrador (navegador y LA TERRAZA) y entran en la cola de Encargos.
import { appLogo } from './workspace.js';
const $=id=>document.getElementById(id);
const names={temario:'Temario',juegos:'Juegos',interfaz:'Interfaz',landing:'Landing'};
const node=(tag,text,cls)=>{const element=document.createElement(tag);if(text!==undefined)element.textContent=text;if(cls)element.className=cls;return element;};
const routeId=()=>/^#contenido\/([a-f0-9]{8,64})$/.exec(location.hash)?.[1];
export function setupContentEditor({api,feedback}){
  const appList=$('content-apps'),kinds=$('content-kinds'),search=$('content-search'),results=$('content-results'),dialog=$('content-dialog'),fields=$('content-fields'),note=$('content-note'),more=$('content-more'),placeholder=$('content-placeholder');
  const filter={app:'',kind:''};
  try{Object.assign(filter,JSON.parse(localStorage.getItem('terrace-content-filter'))||{});}catch{}
  let generation=0,selectionGeneration=0,selected,values={},revision=0,saving=Promise.resolve(),timer,searchTimer,blocked=false,requestId,submitting=false,offset=0,apps=[];
  const isOpen=()=>!dialog.hidden;
  const key=id=>'terrace-content-draft:'+id;
  const error=message=>{const host=$('content-error');host.textContent=message||'';host.hidden=!message;};
  const remember=()=>{try{localStorage.setItem('terrace-content-filter',JSON.stringify(filter));}catch{}};
  function localSave(){if(!selected)return;try{localStorage.setItem(key(selected.id),JSON.stringify({version:selected.version,values,note:note.value,requestId}));}catch{} }
  function changed(){return selected?.fields.filter(f=>Object.hasOwn(values,f.id)&&values[f.id]!==f.value)||[];}
  function controls(){ $('content-submit').disabled=submitting||blocked||!changed().length;$('content-request').disabled=submitting||blocked||!note.value.trim(); }
  function draft(){
    clearTimeout(timer);localSave();controls();
    const entry=selected;if(!entry||blocked)return saving;
    const snapshot={id:entry.id,version:entry.version,values:{...values},note:note.value};
    saving=saving.catch(()=>{}).then(async()=>{
      if(selected!==entry||blocked)return;
      $('content-draft-status').textContent='Guardando borrador…';
      try{const data=await api('/api/content/draft','PUT',{...snapshot,revision});if(selected===entry){revision=data.revision;$('content-draft-status').textContent='Borrador guardado en LA TERRAZA.';}}
      catch(problem){if(selected===entry){if(problem.status===409)blocked=true;error(problem.message);$('content-draft-status').textContent='El borrador sigue conservado en este navegador.';controls();}}
    });return saving;
  }
  function schedule(){requestId=undefined;localSave();controls();clearTimeout(timer);timer=setTimeout(draft,550);}

  // Lista de apps (con el número de piezas) y tipos de la app elegida.
  function renderApps(){
    const total=apps.reduce((sum,row)=>sum+row.count,0);
    const rows=[{id:'',name:'Todas las apps',count:total},...apps];
    appList.replaceChildren(...rows.map(row=>{
      const pick=node('button',undefined,'apps-pick');pick.type='button';pick.dataset.contentApp=row.id||'todas';
      if(row.id===filter.app)pick.setAttribute('aria-current','true');
      const mark=node('span',undefined,'apps-mark apps-mark-small');mark.dataset.mark=row.id||'todas';
      mark.append(row.id?(appLogo(row.id)||node('span',row.id==='gadeos'?'G':row.name.slice(0,1))):node('span','∗'));
      const copy=node('span',undefined,'apps-pick-copy');copy.append(node('strong',row.name.charAt(0).toUpperCase()+row.name.slice(1)),node('small',row.count.toLocaleString('es-ES')+' piezas','apps-pick-state'));
      pick.append(mark,copy);
      pick.addEventListener('click',()=>{if(filter.app===row.id)return;filter.app=row.id;filter.kind='';remember();void load();});
      const item=node('li');item.append(pick);return item;
    }));
    // En móvil la lista es una fila desplazable: deja visible la app elegida.
    const current=appList.querySelector('[aria-current]');if(current&&appList.scrollWidth>appList.clientWidth)appList.scrollLeft=current.parentElement.offsetLeft-8;
  }
  function renderKinds(counts){
    // Un servidor sin recuentos por tipo muestra todos los tipos sin número.
    const known=counts!==null;counts=counts||{};
    const options=[['','Todo',Object.values(counts).reduce((a,b)=>a+b,0)],...Object.entries(names).filter(([id])=>!known||counts[id]||filter.kind===id).map(([id,label])=>[id,label,counts[id]||0])];
    const buttons=options.map(([id,label,count])=>{
      const option=node('button',known?label+' · '+count.toLocaleString('es-ES'):label,'apps-area-option');option.type='button';option.setAttribute('role','radio');option.dataset.kind=id;
      const on=filter.kind===id;option.setAttribute('aria-checked',String(on));option.tabIndex=on?0:-1;
      option.addEventListener('click',()=>{if(filter.kind===id)return;filter.kind=id;remember();void load();});
      option.addEventListener('keydown',event=>{
        const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];if(!step)return;event.preventDefault();
        const next=buttons[(buttons.indexOf(option)+step+buttons.length)%buttons.length];next.click();requestAnimationFrame(()=>kinds.querySelector('[aria-checked="true"]')?.focus());
      });
      return option;
    });
    kinds.replaceChildren(...buttons);
  }
  function row(item,data){
    const card=node('button',undefined,'content-row');card.type='button';card.dataset.contentId=item.id;
    if(selected?.id===item.id||routeId()===item.id)card.setAttribute('aria-current','true');
    const meta=node('span',undefined,'content-meta');
    if(!filter.app)meta.append(node('span',data.apps.find(a=>a.id===item.app)?.name||item.app));
    meta.append(node('span',names[item.category],'content-kind'));
    const detail=item.inside?item.inside+' piezas dentro':item.fields+' campos';
    card.append(node('strong',item.title),node('span',item.preview,'content-preview'),meta);meta.append(node('span',detail));
    card.addEventListener('click',()=>open(item.id));
    return card;
  }
  async function load(fresh=false,append=false){
    const current=++generation;
    if(!append)offset=0;
    $('content-status').textContent='Buscando en el contenido de tus apps…';results.setAttribute('aria-busy','true');
    try{
      const data=await api('/api/content/catalog?'+new URLSearchParams({app:filter.app,kind:filter.kind,q:search.value,offset:String(offset),...(fresh?{refresh:'1'}:{})}));
      if(current!==generation)return;
      apps=data.apps;
      if(filter.app&&!apps.some(row=>row.id===filter.app))apps.push({id:filter.app,name:filter.app,count:0});
      renderApps();renderKinds(data.kinds||null);
      $('content-live').hidden=filter.app!=='gadeos';
      const shown=(data.offset||0)+data.items.length;
      const what=search.value.trim()?'resultados':data.browse===true?'piezas principales':'piezas';
      $('content-status').textContent=data.total.toLocaleString('es-ES')+' '+what+(data.total>shown?' · mostrando '+shown.toLocaleString('es-ES'):'')+'.';
      if(!append)results.replaceChildren();
      results.append(...data.items.map(item=>row(item,data)));
      if(!data.items.length&&!append)results.append(node('p',search.value.trim()?'No hay coincidencias. Prueba con otra palabra o con Todo.':'Esta app no tiene piezas de este tipo.','card content-none'));
      offset=shown;more.hidden=data.total<=shown;
      const issues=$('content-issues');issues.hidden=!data.issues.length;issues.querySelector('div').replaceChildren(...data.issues.map(row=>node('p',row.file+' · '+row.message)));
    }catch(problem){if(current===generation)$('content-status').textContent=problem.message;}
    finally{if(current===generation)results.removeAttribute('aria-busy');}
  }
  function showEditor(){dialog.hidden=false;placeholder.hidden=true;document.querySelector('[data-page="contenido"]').classList.add('content-editing');}
  function hideEditor(){
    clearTimeout(timer);selected=undefined;selectionGeneration++;dialog.hidden=true;placeholder.hidden=false;
    document.querySelector('[data-page="contenido"]').classList.remove('content-editing');
    results.querySelectorAll('[aria-current]').forEach(item=>item.removeAttribute('aria-current'));
    if(routeId())history.replaceState(null,'','#contenido');
  }
  async function open(id){
    if(selected?.id===id&&isOpen())return; // ya abierta: conserva el borrador y su revisión
    const selection=++selectionGeneration;
    if(isOpen())await draft();
    if(location.hash!=='#contenido/'+id)history.replaceState(null,'','#contenido/'+id);
    results.querySelectorAll('.content-row').forEach(item=>{if(item.dataset.contentId===id)item.setAttribute('aria-current','true');else item.removeAttribute('aria-current');});
    selected=undefined;fields.replaceChildren(node('p','Abriendo contenido…'));error('');$('content-item-title').textContent='Contenido';showEditor();
    try{
      const entry=await api('/api/content/item?id='+encodeURIComponent(id));
      if(!isOpen()||selection!==selectionGeneration)return;
      selected=entry;revision=entry.draft.revision;blocked=false;requestId=undefined;
      let restored;try{restored=JSON.parse(localStorage.getItem(key(id)));}catch{}
      const draftData=restored||entry.draft;values={...draftData.values};note.value=draftData.note||'';requestId=draftData.requestId;
      $('content-item-title').textContent=entry.title;$('content-item-app').textContent=entry.appName+' · '+names[entry.category];$('content-source').textContent=entry.file;
      const parent=$('content-parent');parent.replaceChildren();if(entry.parent){const back=node('button','← '+entry.parent.title,'button secondary');back.type='button';back.addEventListener('click',()=>open(entry.parent.id));parent.append(back);}
      const children=$('content-children');children.hidden=!entry.children.length;children.querySelector('div').replaceChildren(...entry.children.map(child=>{const link=node('button',child.title+' →','button secondary');link.type='button';link.addEventListener('click',()=>open(child.id));return link;}));
      fields.replaceChildren();
      for(const field of entry.fields){
        const wrapper=node('label',undefined,'content-field'),caption=node('span',field.label);wrapper.append(caption);
        let input;
        if(field.choices){input=node('select');for(const option of field.choices)input.append(new Option(values[option.fieldId]??option.label,String(option.value)));input.value=String(values[field.id]??field.value);}
        else if(typeof field.value==='boolean'){input=node('select');input.append(new Option('Sí','true'),new Option('No','false'));input.value=String(values[field.id]??field.value);}
        else if(typeof field.value==='number'){input=node('input');input.type='number';input.value=String(values[field.id]??field.value);input.step='any';}
        else{input=node('textarea');input.value=values[field.id]??field.value;input.rows=field.value.length>250?6:field.value.length>90?3:2;input.maxLength=30000;}
        input.dataset.contentField=field.id;
        input.setAttribute('aria-label',field.label);
        input.addEventListener('input',()=>{
          values[field.id]=typeof field.value==='number'?Number(input.value):typeof field.value==='boolean'?input.value==='true':input.value;
          wrapper.classList.toggle('is-changed',values[field.id]!==field.value);
          for(const choiceField of selected.fields.filter(f=>f.choices)){
            const select=fields.querySelector('[data-content-field="'+choiceField.id+'"]');
            choiceField.choices.forEach((option,index)=>{if(select?.options[index])select.options[index].textContent=values[option.fieldId]??option.label;});
          }
          schedule();
        });
        if(Object.hasOwn(values,field.id)&&values[field.id]!==field.value)wrapper.classList.add('is-changed');
        wrapper.append(input);
        const original=node('details',undefined,'content-original');original.append(node('summary','Ver texto actual'),node('p',String(field.choices?.find(o=>o.value===field.value)?.label??field.value)));wrapper.append(original);fields.append(wrapper);
      }
      $('content-draft-status').textContent=draftData.version&&draftData.version!==entry.version?'Hay un borrador de una versión anterior. Compara cada campo con «Ver texto actual» antes de aplicarlo.':'Puedes editar los campos. El borrador se guarda automáticamente.';
      controls();
      // En pantallas estrechas el editor sustituye a la lista: lleva el foco y la vista a su título.
      if(matchMedia('(max-width: 1180px)').matches){const title=$('content-item-title');title.focus({preventScroll:true});dialog.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
    }catch(problem){error(problem.message);fields.replaceChildren();}
  }
  async function submit(improvement=false){
    if(submitting||!selected||blocked)return;error('');await draft();if(blocked)return;
    if(improvement&&changed().length){error('Aplica primero las correcciones de los campos. Después puedes encargar una mejora sobre la nueva versión.');return;}
    submitting=true;controls();requestId ||= crypto.randomUUID();localSave();
    let engine='codex',model;try{engine=localStorage.getItem('terrace-chat-provider')||'codex';model=localStorage.getItem('terrace-chat-model-'+engine)||(engine==='codex'?localStorage.getItem('terrace-chat-model'):undefined)||undefined;}catch{}
    try{
      await api('/api/content/submit','POST',{id:selected.id,version:selected.version,values:improvement?{}:values,note:improvement?note.value:'',requestId,engine,...(model?{model}:{})});
      localStorage.removeItem(key(selected.id));
      // Retire this draft only if it is still ours; newer tabs must keep their changes.
      await api('/api/content/draft','PUT',{id:selected.id,version:selected.version,revision,values:{},note:''}).catch(()=>{});
      hideEditor();feedback('Corrección guardada en Encargos. Puedes seguir editando otras piezas.');location.hash='chat';
    }catch(problem){error(problem.message);localSave();}
    finally{submitting=false;controls();}
  }
  async function close(){const id=selected?.id;await draft();hideEditor();if(id)results.querySelector('[data-content-id="'+id+'"]')?.focus();}
  $('content-close').addEventListener('click',close);
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.target.closest('select')){event.preventDefault();void close();}});
  $('content-submit').addEventListener('click',()=>submit(false));$('content-request').addEventListener('click',()=>submit(true));note.addEventListener('input',schedule);
  $('content-refresh').addEventListener('click',()=>load(true));
  more.addEventListener('click',()=>load(false,true));
  search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>load(),250);});
  $('content-live').addEventListener('click',()=>window.dispatchEvent(new Event('terrace-content-live')));
  window.addEventListener('terrace-content-app',event=>{filter.app=event.detail.app;filter.kind='';search.value='';remember();if(isOpen())hideEditor();void load();});
  const onPage=()=>location.hash==='#contenido'||location.hash.startsWith('#contenido/');
  let loaded=false;
  function route(){
    if(!onPage())return;
    if(!loaded){loaded=true;void load();}
    const id=routeId();
    if(id&&selected?.id!==id&&!(isOpen()&&!selected))void open(id);
    else if(!id&&isOpen())void close();
  }
  window.addEventListener('hashchange',()=>{if(location.hash==='#contenido')void load();route();});
  route();
}
