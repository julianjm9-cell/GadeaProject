/* Pending study edits are private to an account and a tab, never auto-merged. */
(() => {
  'use strict';
  let prefix = '', key = '', version = 0;
  const token = crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
  function rows() {
    try {
      const found=[];
      for(const name of Object.keys(localStorage).filter(name=>name.startsWith(prefix))) {
        let row;try{row=JSON.parse(localStorage.getItem(name));}catch{}
        if(!row?.snapshot || !(row.at>Date.now()-7*86400000)){localStorage.removeItem(name);continue;}
        found.push({...row,key:name});
      }
      return found;
    } catch { return []; }
  }
  function capture(snapshot, etag) {
    if(!key)return null;
    const serial=++version;
    try {
      localStorage.setItem(key,JSON.stringify({at:Date.now(),serial,etag,snapshot:JSON.parse(snapshot)}));
      rows().sort((a,b)=>b.at-a.at).slice(5).forEach(row=>localStorage.removeItem(row.key));
      return serial;
    } catch { return null; }
  }
  function saved(serial, etag) { if(!key)return;try{if(serial===version)localStorage.removeItem(key);else {const row=JSON.parse(localStorage.getItem(key));if(row){row.etag=etag;localStorage.setItem(key,JSON.stringify(row));}}}catch{} }
  function init(account, etag, current) {
    window.esoRecovery.showConflict=null;
    if(!account)return;
    prefix='eso.pending.'+account+'.';key=prefix+token;
    const pending=rows().sort((a,b)=>b.at-a.at).find(row=>JSON.stringify(row.snapshot)!==JSON.stringify(current));
    if(!pending)return;
    const node=document.getElementById('esoSaveStatus');
    const download=document.createElement('button');
    download.type='button';
    download.textContent='Descargar copia pendiente';
    download.onclick=()=>{
      const blob=new Blob([JSON.stringify(pending.snapshot,null,2)],{type:'application/json'});
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='eso-progreso-recuperable.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
    function notice(message, action) {
      showEsoSaveStatus('recovery',message);
      node.append(download);
      if(action)node.append(action);
    }
    if(!etag || pending.etag!==etag){
      notice('Has abierto la versión del servidor. Hay una copia pendiente de otra versión que puedes descargar para comparar.');
      return;
    }
    const recover=document.createElement('button');
    recover.type='button';
    recover.textContent='Recuperar cambios pendientes';
    recover.onclick=async()=>{
      if(recover.disabled || !confirm('¿Recuperar los cambios pendientes de esta cuenta?'))return;
      recover.disabled=true;
      const serial=version;
      try{
        await esoStateSaveQueue;
        if(serial!==version || pending.etag!==esoStateETag || esoSaveBlocked)return;
        const latest=await backend('/api/state',{versionOnly:true,cache:'no-store'});
        // The user may have made another edit while the request was in flight.
        if(serial!==version || pending.etag!==esoStateETag || esoSaveBlocked)return;
        if(!latest)throw new Error('No se pudo comprobar la versión.');
        if(latest!==pending.etag){
          esoSaveBlocked=true;
          const reload=document.createElement('button');
          reload.type='button';
          reload.textContent='Recargar';
          reload.onclick=()=>location.reload();
          window.esoRecovery.showConflict=()=>{
            notice('El progreso guardado ha cambiado. Recarga para ver la versión más reciente. Tu copia pendiente se conserva.',reload);
            return true;
          };
          window.esoRecovery.showConflict();
          return;
        }
        state={...state,...pending.snapshot};
        render();
        if(await saveState())try{localStorage.removeItem(pending.key);}catch{}
      }catch{
        if(serial===version)notice('No se ha podido comprobar la versión guardada. Tu copia pendiente se conserva.',recover);
      }finally{
        recover.disabled=false;
      }
    };
    notice('Hay cambios pendientes de una sesión anterior. Puedes recuperarlos o descargar una copia antes de continuar.',recover);
  }
  window.esoRecovery={init,capture,saved};
})();
