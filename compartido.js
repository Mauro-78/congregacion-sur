/* Con quién se comparte cada app: botón 👥 en el encabezado, solo para el superusuario.
   Los datos los protege Supabase (RLS): a cualquier otro usuario, permisos y perfiles le devuelven solo lo suyo. */
(function(){
  const APP=(location.pathname.split('/').pop()||'').replace('.html','').replace(/^gestion$/,'publicadores');
  const NOMBRES={publicadores:'Gestión de Publicadores',territorios:'Territorios',agenda:'Agenda y anuncios',programa:'Programa semanal',conferencias:'Conferencias',turnos:'Turnos de servicio',necesidades:'Necesidades locales',conmemoracion:'Conmemoración',vmc:'Vida y Ministerio',telefonica:'Predicación telefónica',mapa:'Mapa de territorios y salidas',misdatos:'Mis datos',aprobaciones:'Aprobaciones',ancianos:'Reuniones de ancianos',limpieza:'Limpieza y mantenimiento',visita:'Visita del superintendente'};
  if(!NOMBRES[APP])return;
  const TODOS=['agenda','programa','telefonica','mapa','misdatos'];
  // Qué puede hacer cada uno, en el orden en que se muestra
  const ROLES={
    publicadores:{admin:'Administradores',cargador:'Cargan informes',ver:'Solo ver'},
    territorios:{admin:'Encargados',aux:'Auxiliares',ver:'Solo ver'},
    agenda:{admin:'Ven también lo de ancianos'},
    conferencias:{admin:'Encargados',ver:'Solo ver'},
    turnos:{admin:'Encargados',ver:'Solo ver'},
    necesidades:{admin:'Pueden editar',ver:'Solo ver'},
    conmemoracion:{admin:'Pueden editar',ver:'Solo ver'},
    vmc:{admin:'Superintendente (hace todo)',aux:'Auxiliares',envios:'Solo envían los S-89'},
    misdatos:{admin:'Revisan los cambios que informan'}
  };
  // Gestión: qué botones son solo del secretario y cuáles ve también el resto (los del candado llevan la clase soloSec en gestion.html)
  const BOTONES={
    secretario:[['En la lista','Nuevo publicador, CSV, Imprimir'],['En la ficha de cada persona','Traer historial, CSV, Imprimir, Eliminar'],['En el respaldo de otra congregación','Borrar el archivo'],['En Grupos','Asignar funciones, Cambiar de grupo'],['En Asistencia','Cargar, corregir y borrar reuniones (los demás solo miran)'],['En Novedades','Novedad, Visita, corregir y borrar (los demás solo miran; el auxiliar del Secretario no las ve)'],['Carga del mes','Cargar otro grupo (los demás cargan y corrigen solo a los de su grupo)']],
    resto:[['En la lista','Cargar la actividad del mes y Mes a un grupo (solo su grupo), Ver como tabla o tarjetas'],['En la ficha de cada persona','De su grupo: Editar datos, Cargar / Corregir actividad, Agregar mes (si falta alguno). De todos: Ver datos, Promedios P. Regular'],['En el respaldo de otra congregación','Ver el archivo']]
  };
  const OTROS={admin:'Encargados',aux:'Auxiliares',ver:'Solo ver'};
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const personas=n=>n===1?'1 persona':n+' personas';

  // Dibujo blanco propio: el emoji 👥 casi no se distingue sobre el encabezado azul
  const ICONO='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M1 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5z"/><path d="M15.5 4.2a4 4 0 0 1 0 7.6 6 6 0 0 0 0-7.6zM18.8 20c0-2.700-1.200-4.900-3.100-6.300 4 .1 7.300 2.500 7.300 6.300z"/></svg>';
  function cliente(){
    try{if(typeof sb!=='undefined'&&sb&&sb.rpc)return sb}catch(e){}
    try{if(typeof NUBE!=='undefined'&&NUBE.sb)return NUBE.sb}catch(e){}
    return window.__sb||null;
  }
  async function leer(q){const {data,error}=await q;if(error)throw error;return data||[]}

  async function traer(c){
    const [perf,perm,vinc,usos,enc,auxS]=await Promise.all([
      leer(c.from('perfiles').select('id,nombre,usuario,categoria,cargo,es_super').eq('activo',true)),
      leer(c.from('permisos').select('user_id,rol').eq('app',APP)),
      leer(c.from('pub_usuario').select('pub_id,user_id')),
      leer(c.from('nombres_uso').select('pub_id,uso')),
      leer(c.from('encargados_grupo').select('app,grupo,user_id')),
      APP==='publicadores'?leer(c.from('responsabilidad_aux').select('user_id').eq('cargo','Secretario')):[]]);
    const uso={},nombre={};
    usos.forEach(u=>uso[u.pub_id]=u.uso);
    vinc.forEach(v=>{if(uso[v.pub_id])nombre[v.user_id]=uso[v.pub_id]});
    const gente=new Map(perf.filter(p=>!p.es_super).map(p=>[p.id,{id:p.id,nombre:nombre[p.id]||p.nombre||p.usuario,categoria:p.categoria,cargo:p.cargo,auxSec:auxS.some(a=>a.user_id===p.id)}]));
    return {gente,perm:perm.filter(p=>gente.has(p.user_id)),enc:enc.filter(e=>gente.has(e.user_id))};
  }
  // "Grupos 1 y 3 · Congregación"
  function gruposDe(enc,app,uid){
    const g=enc.filter(e=>e.app===app&&e.user_id===uid).map(e=>e.grupo);
    const n=g.filter(x=>x!=='cong').map(x=>x.replace(/^g/,'')).sort((a,b)=>a-b);
    const t=[];
    if(n.length)t.push((n.length>1?'Grupos ':'Grupo ')+(n.length>1?n.slice(0,-1).join(', ')+' y '+n[n.length-1]:n[0]));
    if(g.includes('cong'))t.push('Congregación');
    return t.join(' · ');
  }
  // Arma las secciones que se muestran: [{titulo,aviso,gente:[{nombre,detalle}]}]
  function secciones({gente,perm,enc}){
    const S=[],orden=l=>l.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
    const agregar=(titulo,l,aviso)=>{if(l.length)S.push({titulo,aviso,gente:orden(l)})};
    if(APP==='telefonica'){
      // Acá manda la lista "Asignan calles" de los Ajustes de Territorios; el permiso suelto solo vale si esa lista está vacía
      const asignan=new Set(enc.filter(e=>e.app==='telefonica').map(e=>e.user_id));
      const conPermiso=perm.filter(p=>p.rol==='admin').map(p=>p.user_id);
      agregar('Asignan calles',[...asignan].map(id=>({nombre:gente.get(id).nombre,detalle:gruposDe(enc,'telefonica',id)})));
      const resto=conPermiso.filter(id=>!asignan.has(id)).map(id=>({nombre:gente.get(id).nombre,detalle:''}));
      if(asignan.size)agregar('Tienen el permiso, pero ningún grupo',resto,'Hoy entran como cualquier publicador, porque no están en la lista de quienes asignan calles (Territorios → Ajustes).');
      else agregar('Administran todos los grupos',resto);
      return S;
    }
    const roles=ROLES[APP]||OTROS,cargados=new Set(perm.map(p=>p.user_id));
    const l=perm.map(p=>({id:p.user_id,rol:p.rol,detalle:''}));
    // Los ancianos ven Turnos aunque no tengan el permiso cargado (igual que en mi_sesion)
    if(APP==='turnos')gente.forEach(g=>{if(g.categoria==='anciano'&&!cargados.has(g.id))l.push({id:g.id,rol:'ver',detalle:'Por ser anciano'})});
    if(APP==='territorios')l.forEach(x=>{if(x.rol==='ver')return;const g=gruposDe(enc,'salidas',x.id);x.detalle=[g?'Arma salidas: '+g:'No arma salidas',...[['publica','Predicación pública'],['edificios','Edificios']].filter(([a])=>enc.some(e=>e.app===a&&e.user_id===x.id)).map(([,t])=>t)].join(' · ')});
    l.forEach(x=>{if(gente.get(x.id).auxSec)x.detalle='Auxiliar del Secretario: ve y hace lo mismo que él'+(x.rol==='cargador'?', menos Novedades':'')});
    const claves=[...new Set([...Object.keys(roles),...l.map(x=>x.rol)])];
    claves.forEach(r=>agregar(roles[r]||r,l.filter(x=>x.rol===r).map(x=>({nombre:gente.get(x.id).nombre,detalle:x.detalle}))));
    return S;
  }

  function listaBotones({gente}){
    if(APP!=='publicadores')return'';
    const s=[...gente.values()].find(g=>g.cargo==='Secretario'),a=[...gente.values()].find(g=>g.auxSec);
    const ul=l=>`<ul>${l.map(([d,b])=>`<li>${esc(b)}<small>${esc(d)}</small></li>`).join('')}</ul>`;
    return `<h3>Botones con 🔒: solo ${s?esc(s.nombre)+' (secretario)':'el secretario'}${a?', '+esc(a.nombre)+' (su auxiliar)':''} y vos</h3>${s?'':'<p class="cA">Hoy no hay ningún secretario elegido.</p>'}${ul(BOTONES.secretario)}<h3>Botones sin 🔒: también el resto</h3>${ul(BOTONES.resto)}`;
  }

  const CSS=`
  #btnComp{order:0;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:inherit;font-size:16px;font-weight:800;line-height:1;min-height:40px;min-width:42px;padding:6px 10px;border-radius:9px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.45);color:#fff;cursor:pointer;white-space:nowrap}
  #btnComp:hover{background:rgba(255,255,255,.28)}
  #compFondo{position:fixed;inset:0;z-index:5000;background:#000a;display:flex;align-items:center;justify-content:center;padding:14px}
  #compCaja{--cf:#17191f;--ct:#e9edf3;--cs:#a9b3c1;--cl:#2f3440;--ca:#8fb4ff;background:var(--cf);color:var(--ct);border:1px solid var(--cl);border-radius:16px;width:min(480px,100%);max-height:88vh;display:flex;flex-direction:column;overflow:hidden;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}
  [data-tema=claro] #compCaja{--cf:#fff;--ct:#1b2230;--cs:#5d6878;--cl:#d8dee8;--ca:#1d4fb8}
  #compCaja .cH{display:flex;gap:10px;align-items:flex-start;padding:16px 16px 12px;border-bottom:1px solid var(--cl)}
  #compCaja h2{margin:0;font-size:20px;line-height:1.25;color:var(--ct)}#compCaja .cN{font-size:15px;color:var(--cs)}
  #compCaja .cX{margin-left:auto;flex:none;width:44px;height:44px;border-radius:50%;border:1px solid var(--cl);background:transparent;color:var(--ct);font-size:20px;line-height:1;cursor:pointer}
  #compCaja .cB{overflow:auto;padding:4px 16px 16px}
  #compCaja h3{margin:16px 0 4px;font-size:16px;color:var(--ca)}
  #compCaja ul{list-style:none;margin:0;padding:0}
  #compCaja li{padding:9px 0;border-bottom:1px solid var(--cl);font-size:17px;color:var(--ct)}#compCaja li:last-child{border-bottom:0}
  #compCaja li small{display:block;font-size:14.5px;color:var(--cs)}
  #compCaja .cT{margin:14px 0 0;padding:12px;border:1px solid var(--cl);border-radius:12px;font-size:16.5px}
  #compCaja .cA{margin:0 0 4px;font-size:14.5px;color:var(--cs)}
  #compCaja .cP{margin:0;padding:12px 16px;border-top:1px solid var(--cl);font-size:14.5px;color:var(--cs)}
  @media print{#btnComp,#compFondo{display:none!important}}
  /* celular: el número va en la esquina */
  @media(max-width:700px){#btnComp{position:relative;width:42px;padding:6px 0}
    #btnComp span{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#fff;color:#0d47a1;font-size:12.5px;line-height:20px;text-align:center}}
  @media(max-width:800px){header:not(.abierto):has(#hdrMas) #btnComp{display:none}header.abierto #btnComp{order:5}}`;

  function cerrar(){const f=document.getElementById('compFondo');if(f)f.remove();document.removeEventListener('keydown',tecla,true);const b=document.getElementById('btnComp');if(b)b.focus()}
  function tecla(e){if(e.key==='Escape'){e.stopPropagation();cerrar()}}
  function mostrar(d){
    const S=secciones(d),todos=TODOS.includes(APP);
    const f=document.createElement('div');f.id='compFondo';
    f.innerHTML=`<div id="compCaja" role="dialog" aria-modal="true" aria-labelledby="compTit">
      <div class="cH"><div><h2 id="compTit">👥 Con quién la comparto</h2><div class="cN">${esc(NOMBRES[APP])}</div></div><button type="button" class="cX" aria-label="Cerrar">✕</button></div>
      <div class="cB">${todos?`<p class="cT"><b>La ven todos</b> los que tienen usuario (${personas(d.gente.size)}).${S.length?' Además, estos pueden hacer algo más:':''}</p>`:''}
      ${S.map(s=>`<h3>${esc(s.titulo)} (${s.gente.length})</h3>${s.aviso?`<p class="cA">${esc(s.aviso)}</p>`:''}<ul>${s.gente.map(g=>`<li>${esc(g.nombre)}${g.detalle?`<small>${esc(g.detalle)}</small>`:''}</li>`).join('')}</ul>`).join('')}${listaBotones(d)}</div>
      <p class="cP">🔒 Esto lo ves solo vos. Para cambiarlo: Portal → Usuarios y permisos${APP==='territorios'?'. Quién arma las salidas se cambia en Ajustes':APP==='telefonica'?'. Quién asigna calles se cambia en Territorios → Ajustes':''}.</p></div>`;
    f.addEventListener('click',e=>{if(e.target===f)cerrar()});
    f.querySelector('.cX').addEventListener('click',cerrar);
    document.body.appendChild(f);document.addEventListener('keydown',tecla,true);f.querySelector('.cX').focus();
  }

  async function iniciarBoton(){
    const c=cliente();if(!c)return;
    const {data:{session}}=await c.auth.getSession();if(!session)return;
    const yo=await leer(c.from('perfiles').select('es_super').eq('id',session.user.id).eq('activo',true));
    if(!yo[0]||!yo[0].es_super)return;
    const d=await traer(c),S=secciones(d),todos=TODOS.includes(APP);
    if(!todos&&!S.length)return; // no se comparte con nadie
    const tema=document.querySelector('header .btnTema');if(!tema||document.getElementById('btnComp'))return;
    const n=S.reduce((t,s)=>t+s.gente.length,0);
    const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    const b=document.createElement('button');b.id='btnComp';b.type='button';
    b.innerHTML=ICONO+(todos?'':`<span>${n}</span>`);
    b.title=todos?'La ven todos. Tocá para ver quiénes pueden hacer algo más':'Compartida con '+personas(n);b.setAttribute('aria-label',b.title);
    // Se vuelve a leer al tocar, por si los permisos cambiaron con la página abierta
    b.addEventListener('click',async()=>{b.disabled=true;let x=d;try{x=await traer(c)}catch(e){}b.disabled=false;mostrar(x)});
    tema.parentNode.insertBefore(b,tema);
  }
  // Si algo falla no se muestra el botón: nunca tiene que molestar a la app
  let intentos=0;
  (function esperar(){
    if(!cliente()||!document.querySelector('header .btnTema')){if(++intentos<40)setTimeout(esperar,250);return}
    iniciarBoton().catch(e=>console.warn('compartido:',e));
  })();
})();
