'use strict';
const cards = [...document.querySelectorAll('.app-card')];
const search = document.querySelector('#search');
const filters = [...document.querySelectorAll('[data-filter]')];
const storageKey = 'fran-apps-favorites-v1';
let favorites = new Set();
try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) favorites = new Set(saved.filter(id => typeof id === 'string')); } catch {}
let selected = 'Todas', mode = 'all';
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function render() {
  const query = normalize(search.value.trim());
  let count = 0;
  cards.forEach(card => {
    const favored = favorites.has(card.dataset.id);
    const button = card.querySelector('.favorite');
    button.setAttribute('aria-pressed', String(favored));
    button.setAttribute('aria-label', `${favored ? 'Quitar' : 'Añadir'} ${button.dataset.name} ${favored ? 'de' : 'a'} favoritos`);
    button.textContent = favored ? '★' : '☆';
    card.hidden = (mode !== 'all' && card.dataset.health !== mode) || !((selected === 'Todas' || (selected === 'Favoritos' ? favored : selected === card.dataset.category)) && normalize(card.dataset.search).includes(query));
    if (!card.hidden) count++;
  });
  document.querySelector('.count').textContent = count;
  document.querySelector('#result-status').textContent = `${count} ${count === 1 ? 'aplicación' : 'aplicaciones'}`;
  document.querySelector('#empty').hidden = count > 0;
  const noFavorites = selected === 'Favoritos' && favorites.size === 0;
  document.querySelector('#empty-title').textContent = noFavorites ? 'Tus favoritas, más cerca' : 'No encontramos esa app';
  document.querySelector('#empty-message').textContent = noFavorites ? 'Toca la estrella de una app para guardarla aquí.' : 'Prueba con otro nombre o categoría.';
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === selected)));
}
search.addEventListener('input', render);
filters.forEach(button => button.addEventListener('click', () => { selected = button.dataset.filter; render(); }));
cards.forEach(card => {
  card.querySelector('.favorite').addEventListener('click', () => {
    const id = card.dataset.id;
    favorites.has(id) ? favorites.delete(id) : favorites.add(id);
    try { localStorage.setItem(storageKey, JSON.stringify([...favorites])); } catch { document.querySelector('#storage-status').textContent = 'El navegador no permite guardar favoritos. Se conservarán durante esta visita.'; }
    render();
  });
  const img = card.querySelector('img');
  if (img) { img.addEventListener('error', () => { img.hidden = true; }); if (img.complete && !img.naturalWidth) img.hidden = true; }
});
document.querySelector('#reset').addEventListener('click', () => { setMode('all'); selected = 'Todas'; search.value = ''; render(); search.focus(); });
render();
if ('serviceWorker' in navigator) {
  let refreshing = false;
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !refreshing) { refreshing = true; if (!search.value && document.activeElement !== search) window.location.reload(); }
  });
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      registration.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') registration.update().catch(() => {}); });
    } catch { /* The catalog remains usable without offline support. */ }
  });
}

const modes=[...document.querySelectorAll('[data-mode]')];
function setMode(value){
  mode=value;
  for(const b of modes)b.setAttribute('aria-pressed',String(value===b.dataset.mode));
  render();
}
for(const b of modes)b.onclick=()=>setMode(mode===b.dataset.mode?'all':b.dataset.mode);
setMode('all');
const check=document.querySelector('#check'),progress=document.querySelector('#progress');
check.onclick=async()=>{
 if(!navigator.onLine){progress.textContent='Sin conexión. Vuelve a intentarlo cuando tengas red.';return}
 check.disabled=true;
 let done=0,ok=0;
 const queue=cards.slice();
 async function worker(){
  while(queue.length){
   const card=queue.shift(),link=card.querySelector('.app-link'),label=card.querySelector('.open');
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
   try{
    const response=await fetch(link.href,{method:'HEAD',cache:'no-store',credentials:'omit',signal:ctrl.signal});
    if(!response.ok)throw Error('HTTP '+response.status);
    ok++;card.dataset.health='ok';label.textContent='Responde · '+response.status+' ↗';
   }catch(e){card.dataset.health='fail';label.textContent=/^HTTP /.test(e.message)?e.message+' ↗':'Sin verificar ↗'}
   finally{clearTimeout(timer)}
   modes[1].firstChild.textContent=ok;modes[2].firstChild.textContent=++done-ok;
   progress.textContent='Comprobando '+done+' de '+cards.length;render();
  }
 }
 await Promise.all(Array.from({length:4},worker));
 progress.textContent='HTTP · '+new Date().toLocaleTimeString('es-PR')+' · Las páginas sin verificar pueden tener restricciones de red.';
 check.disabled=false;
};
const discover=document.querySelector('#discover'),found=document.querySelector('#found');
discover.ontoggle=async()=>{
 if(!discover.open||found.childElementCount)return;
 found.textContent='Consultando proyectos públicos…';
 try{
 const r=await fetch('https://api.github.com/users/Fravier3/repos?per_page=100&sort=pushed',{credentials:'omit'});
 if(!r.ok)throw Error();
 const rows=await r.json();found.textContent='';
 for(const card of cards){const item=rows.find(x=>x.name===card.dataset.id);if(!item?.pushed_at)continue;const detail=document.createElement("small");detail.textContent="Código · "+new Date(item.pushed_at).toLocaleDateString("es-PR");card.querySelector(".app-link p").append(document.createElement("br"),detail)}
 for(const repo of rows){
  if(!repo.has_pages||['fran-apps','usuariosfran-p-ex','pulsoinfra','userplex'].includes(repo.name.toLowerCase())||!/^[-.\w]+$/.test(repo.name)||cards.some(c=>c.dataset.id===repo.name))continue;
  const a=document.createElement('a');a.href='https://fravier3.github.io/'+repo.name+'/';a.textContent=repo.name+' ↗';a.target='_blank';a.rel='noopener';found.append(a);
 }
 if(!found.children.length)found.textContent='No se encontraron otras páginas públicas.';
 }catch{found.textContent='No se pudo consultar GitHub. Cierra y abre para reintentar.'}
};
