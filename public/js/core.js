// Núcleo compartido: Firebase, datos sincronizados, utilidades y ventanas.
import {firebaseConfig, MODO_PRUEBAS} from '../firebase-config.js';
const B = 'https://www.gstatic.com/firebasejs/13.2.0/';
const {initializeApp} = await import(B + 'firebase-app.js');
export const A = await import(B + 'firebase-auth.js');
const F = await import(B + 'firebase-firestore.js');
const app = initializeApp(firebaseConfig);
export const auth = A.getAuth(app);
const fs = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})});
export {MODO_PRUEBAS};

/* ---------- colecciones ---------- */
export const C = {
  items: 'compra_items', freq: 'compra_frecuentes',
  stock: 'casa_despensa', mant: 'casa_mantenimiento', obj: 'casa_objetos', foto: 'casa_fotos', people: 'casa_personas', rec: 'recetas', recFile: 'recetas_archivos', gastos: 'gastos', gastoFoto: 'gastos_fotos', cfg: 'ajustes'
};
const SYNCED = [C.items, C.freq, C.stock, C.mant, C.obj, C.people, C.rec, C.gastos];
export const data = Object.fromEntries(SYNCED.map(c => [c, {}]));
export const user = {uid: '', name: '', email: ''};
// Hogar activo: todos los datos se guardan en hogares/{id}/<colección>.
export const hogar = {id: '', doc: null};
const P = col => hogar.id ? `hogares/${hogar.id}/${col}` : col;
const subs = {};
export const on = (col, fn) => (subs[col] ??= []).push(fn);
const emit = col => (subs[col] || []).forEach(f => f());

export async function put(col, id, obj) {
  if (col in data) { data[col][id] = obj; emit(col); }
  try { await F.setDoc(F.doc(fs, P(col), id), obj); } catch (e) { toast('No se pudo guardar'); throw e; }
}
export async function del(col, id) {
  if (col in data) { delete data[col][id]; emit(col); }
  try { await F.deleteDoc(F.doc(fs, P(col), id)); } catch (e) { toast('No se pudo borrar'); }
}
export async function getOne(col, id) {
  const s = await F.getDoc(F.doc(fs, P(col), id));
  return s.exists() ? s.data() : null;
}
let unsubs = [];
export function startSync(onReady, onErr) {
  stopSync();
  let n = 0;
  for (const col of SYNCED) {
    let first = true;
    unsubs.push(F.onSnapshot(F.collection(fs, P(col)), s => {
      const m = {}; s.docs.forEach(d => m[d.id] = d.data()); data[col] = m;
      if (first) { first = false; if (++n === SYNCED.length) onReady(); }
      emit(col);
    }, onErr));
  }
}
export function stopSync() {
  unsubs.forEach(f => f()); unsubs = [];
  for (const c in data) data[c] = {};
  SYNCED.forEach(emit);
}

/* ---------- hogares ---------- */
// hogares/{id}: {name, owner (uid), ownerEmail, members: [correos en minúscula], created}
const ALL = Object.values(C);
export async function listHogares(email) {
  const q = email ? F.query(F.collection(fs, 'hogares'), F.where('members', 'array-contains', email)) : F.collection(fs, 'hogares');
  const s = await F.getDocs(q);
  return s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'));
}
export const saveHogar = (id, obj) => F.setDoc(F.doc(fs, 'hogares', id), obj);
export const removeHogar = id => F.deleteDoc(F.doc(fs, 'hogares', id));
export function watchHogar(id, cb, onErr) { return F.onSnapshot(F.doc(fs, 'hogares', id), s => cb(s.exists() ? s.data() : null), onErr); }
// Datos de antes de existir los hogares (colecciones sueltas en la raíz).
export async function legacyCount() {
  let n = 0;
  for (const col of ALL) { try { n += (await F.getDocs(F.collection(fs, col))).size; } catch (e) { if (e.code === 'permission-denied') return -1; throw e; } }
  return n;
}
export async function migrateLegacy(hid, progress) {
  let n = 0;
  for (const col of ALL) {
    const s = await F.getDocs(F.collection(fs, col));
    for (const d of s.docs) { await F.setDoc(F.doc(fs, `hogares/${hid}/${col}`, d.id), d.data()); n++; progress && progress(n); }
  }
  // Una vez copiados, se borran los originales.
  for (const col of ALL) { const s = await F.getDocs(F.collection(fs, col)); for (const d of s.docs) await F.deleteDoc(d.ref); }
  return n;
}

/* ---------- utilidades ---------- */
export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export const key = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clean = (s, n = 80) => cap(String(s || '').trim().replace(/\s+/g, ' ')).slice(0, n);

const pad = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const today = () => iso(new Date());
export const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const validDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
export const daysUntil = s => Math.round((day(s) - day(today())) / 864e5);
export const fmtDay = (s, year) => day(s).toLocaleDateString('es-ES', year === false ? {day: 'numeric', month: 'short'} : {day: 'numeric', month: 'short', year: 'numeric'}).replace('.', '');
export function addTime(s, n, u) {
  const d = day(s), dd = d.getDate();
  if (u === 'dias') d.setDate(dd + n);
  else if (u === 'semanas') d.setDate(dd + 7 * n);
  else {
    d.setDate(1);
    if (u === 'meses') d.setMonth(d.getMonth() + n); else d.setFullYear(d.getFullYear() + n);
    d.setDate(Math.min(dd, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  }
  return iso(d);
}
export function relDays(n) {
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  if (n === -1) return 'ayer';
  return n > 0 ? 'en ' + n + ' días' : 'hace ' + (-n) + ' días';
}

/* ---------- pasillos y adivinar categoría ---------- */
export const CATS = [
  ['fruta','Fruta y verdura','#3f9d4a','manzana,pera,platano,naranja,limon,fresa,uva,melon,sandia,kiwi,aguacate,tomate,lechuga,cebolla,ajo,patata,zanahoria,pimiento,pepino,calabacin,berenjena,espinaca,brocoli,champinon,seta,fruta,verdura,perejil,mandarina,pina,mango,judia verde,calabaza,puerro,coliflor,cilantro,albahaca'],
  ['carne','Carne y pescado','#d2453a','pollo,pechuga,carne,ternera,cerdo,lomo,filete,hamburguesa,salchicha,chorizo,jamon,pavo,pescado,merluza,salmon,atun fresco,gamba,langostino,bacalao,sardina,mejillon,calamar,costilla,carne picada,fuet,salchichon'],
  ['lacteo','Lácteos y huevos','#4a8fd1','leche,yogur,queso,mantequilla,nata,huevo,kefir,batido,cuajada'],
  ['pan','Panadería','#c98a2b','pan,barra,baguette,tostada,bolleria,croissant,magdalena,galleta,bizcocho,pan de molde'],
  ['despensa','Despensa','#a0662f','arroz,pasta,macarron,espagueti,lenteja,garbanzo,alubia,aceite,vinagre,sal,azucar,harina,cafe,cacao,cereal,tomate frito,conserva,atun,especia,salsa,mayonesa,ketchup,miel,mermelada,caldo,levadura,pimienta,oregano,chocolate,patatas fritas,frutos secos'],
  ['congelado','Congelados','#55b3c4','congelado,helado,pizza,guisante,croqueta,hielo,verdura congelada'],
  ['bebida','Bebidas','#8a5cc2','agua,cerveza,vino,refresco,zumo,cola,tonica,gaseosa,leche de avena'],
  ['limpieza','Limpieza y hogar','#2f8f86','lejia,detergente,suavizante,friegasuelos,lavavajillas,estropajo,bayeta,bolsa de basura,bolsas de basura,papel de cocina,papel aluminio,film,servilleta,fregona,pila,bombilla,limpiacristales,ambientador'],
  ['higiene','Higiene','#d46aa0','champu,gel,jabon,pasta de dientes,cepillo de dientes,desodorante,papel higienico,compresa,tampon,panal,toallita,crema,colonia,cuchilla,algodon,bastoncillo,acondicionador'],
  ['otros','Otros','#7a7f87','']
].map(([k, n, c, w]) => ({k, n, c, w: w ? w.split(',') : []}));
export const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));
// Dónde se guarda en casa cada categoría de la compra.
export const CAT2ZONE = {fruta:'nevera', carne:'nevera', lacteo:'nevera', pan:'despensa', despensa:'despensa', congelado:'congelador',
  bebida:'despensa', limpieza:'limpieza', higiene:'bano', otros:'despensa'};
export function guess(name) {
  const n = ' ' + norm(name) + ' '; let best = 'otros', len = 0;
  for (const c of CATS) for (const w of c.w)
    if (w.length > len && new RegExp('[^a-z]' + w + '(s|es)?[^a-z]').test(n)) { best = c.k; len = w.length; }
  return best;
}

/* ---------- aviso con deshacer ---------- */
let tt, undoFn = null;
export function toast(msg, label, fn) {
  $('tm').textContent = msg; $('tb').textContent = label || ''; undoFn = fn || null;
  $('toast').classList.add('on'); clearTimeout(tt);
  tt = setTimeout(() => $('toast').classList.remove('on'), 5000);
}
$('tb').onclick = () => { const f = undoFn; undoFn = null; $('toast').classList.remove('on'); f && f(); };

/* ---------- ventana de edición genérica ---------- */
// fields: [{id,label,type:text|number|date|select|textarea|image,value,options:[[v,l]],ph,hint,half,req}]
export function sheet({title, fields, onSave, onDelete, extra, top}) {
  const f = $('sh');
  f.innerHTML = `<h2>${esc(title)}</h2>${top || ''}<div class="fg">` + fields.map(x => {
    const v = esc(x.value ?? ''), id = 'f_' + x.id;
    const inp = x.type === 'select'
      ? `<select id="${id}">${x.options.map(([o, l]) => `<option value="${esc(o)}"${String(o) === String(x.value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : x.type === 'textarea' ? `<textarea id="${id}" rows="${x.rows || 3}" placeholder="${esc(x.ph || '')}">${v}</textarea>`
      : x.type === 'image' ? `<input id="${id}" type="file" accept="${x.accept || 'image/*'}">`
      : `<input id="${id}" type="${x.type || 'text'}" value="${v}" placeholder="${esc(x.ph || '')}"${x.type === 'number' ? ' inputmode="decimal" step="any" min="0"' : ''}${x.req ? ' required' : ''}>`;
    return `<label class="${x.half ? 'half' : ''}"><span>${esc(x.label)}</span>${inp}${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</label>`;
  }).join('') + `</div>${extra || ''}<div class="acts">${onDelete ? '<button type="button" class="dl" id="sD">Eliminar</button>' : ''}<button type="button" class="cn" id="sX">Cancelar</button><button class="sv">Guardar</button></div>`;
  $('ov').classList.add('on');
  const first = f.querySelector('input:not([type=file]),select'); if (first && !first.value) setTimeout(() => first.focus(), 50);
  $('sX').onclick = closeSheet;
  if (onDelete) $('sD').onclick = () => { closeSheet(); onDelete(); };
  f.onsubmit = e => {
    e.preventDefault();
    const v = {};
    for (const x of fields) {
      const el = $('f_' + x.id);
      v[x.id] = x.type === 'image' ? (el.files[0] || null) : x.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim();
    }
    closeSheet(); onSave(v);
  };
}
export const closeSheet = () => $('ov').classList.remove('on');
// Ventana con contenido propio (la sección se encarga de sus botones).
export function rawSheet(html) {
  const f = $('sh'); f.innerHTML = html; f.onsubmit = e => e.preventDefault();
  $('ov').classList.add('on');
}
$('ov').addEventListener('click', e => { if (e.target.id === 'ov') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); $('pv').classList.remove('on'); } });

/* ---------- fotos (se guardan comprimidas en la base de datos) ---------- */
export async function compress(file, max = 1400) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [.7, .55, .4, .3]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 850000) return u; }
  throw new Error('demasiado grande');
}
export function showPhoto(url) {
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(url || '')) return toast('No se pudo abrir la foto');
  $('pvI').src = url; $('pv').classList.add('on');
}
$('pv').onclick = () => $('pv').classList.remove('on');

/* ---------- archivos ---------- */
export const fileToData = file => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(file); });
