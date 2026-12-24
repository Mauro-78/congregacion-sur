/* Avisos propios del portal, iguales en todas las apps y en lugar de los cuadros del navegador (alert, confirm y prompt).
   toast(texto,milisegundos) muestra un mensaje abajo; si empieza con "Error" o "No se pudo" sale en rojo.
   confirmarBorrar(boton,accion,{titulo,texto,si,no}) pregunta antes de hacer la acción del botón.
   preguntar(texto,{titulo,si,no,peligro}) devuelve una promesa: true si tocó "si"; false si tocó "no", afuera o Escape.
   copiarAMano(titulo,texto) muestra un texto ya seleccionado, para cuando el celular no deja copiar solo.
   Los colores salen de las variables de cada app, así que sirve en modo día y modo noche. */
(function(){
  const CSS=`.avF{position:fixed;inset:0;background:#000a;z-index:6000;display:flex;align-items:center;justify-content:center;padding:16px}
.avC{background:var(--modal);color:var(--txt);border:1px solid var(--linea);border-radius:16px;width:min(440px,100%);max-height:88vh;overflow:auto;padding:20px;box-shadow:0 20px 60px #000a}
.avC h2{margin:0 0 8px;font-size:20px;line-height:1.25}
.avC p{margin:0;font-size:17px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}
.avC textarea{width:100%;margin-top:12px;padding:10px;font-size:17px;line-height:1.4;border:1px solid var(--linea);border-radius:10px;background:var(--inp);color:var(--txt)}
.avB{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.avB button{flex:1 1 120px;min-height:50px;padding:10px 14px;font-size:17px;font-weight:700;line-height:1.2;border-radius:12px;border:1px solid var(--linea);background:var(--card2);color:var(--txt);cursor:pointer}
.avB .avSi{background:#1e6be6;border-color:#1e6be6;color:#fff}.avB .avSi.mal{background:#c62828;border-color:#c62828}
.avB button:focus-visible{outline:3px solid #8fb8ff;outline-offset:2px}
@media print{.avF{display:none}}`;
  let n=0;
  function abrir(titulo,texto,copia,botones){
    if(!document.getElementById('avCss')){const s=document.createElement('style');s.id='avCss';s.textContent=CSS;document.head.appendChild(s)}
    return new Promise(listo=>{
      const antes=document.activeElement,id='av'+(++n),nace=Date.now();
      const f=document.createElement('div');f.className='avF';
      const c=document.createElement('div');c.className='avC';c.setAttribute('role','alertdialog');c.setAttribute('aria-modal','true');
      // textContent y value: los nombres y textos nunca se interpretan como HTML
      const h=document.createElement('h2');h.id=id+'t';h.textContent=titulo;c.appendChild(h);c.setAttribute('aria-labelledby',h.id);
      if(texto){const p=document.createElement('p');p.id=id+'p';p.textContent=texto;c.appendChild(p);c.setAttribute('aria-describedby',p.id)}
      let ta=null;
      if(copia!=null){ta=document.createElement('textarea');ta.readOnly=true;ta.value=copia;ta.rows=Math.min(8,Math.max(1,Math.ceil(copia.length/32)));ta.setAttribute('aria-label',titulo);c.appendChild(ta)}
      const pie=document.createElement('div');pie.className='avB';c.appendChild(pie);
      const fin=v=>{window.removeEventListener('keydown',tecla,true);f.remove();if(antes&&antes.isConnected&&antes.focus)antes.focus({preventScroll:true});listo(v)};
      // un doble toque sobre el botón que abrió el aviso no tiene que contestarlo
      const tocar=v=>()=>{if(Date.now()-nace>350)fin(v)};
      const bs=botones.map(([t,v,cl])=>{const b=document.createElement('button');b.type='button';b.className=cl||'';b.textContent=t;b.onclick=tocar(v);pie.appendChild(b);return b});
      function tecla(e){
        if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();fin(false)}
        else if(e.key==='Tab'){const l=ta?[ta,...bs]:bs,i=l.indexOf(document.activeElement);e.preventDefault();l[(i+(e.shiftKey?-1:1)+l.length)%l.length].focus()}
      }
      f.onclick=e=>{if(e.target===f)tocar(false)()};
      window.addEventListener('keydown',tecla,true);
      f.appendChild(c);document.body.appendChild(f);
      if(ta){ta.focus();ta.select()}else bs[0].focus();
    });
  }
  window.preguntar=(texto,o={})=>abrir(o.titulo||'¿Seguimos?',texto,null,[[o.no||'No',false],[o.si||'Sí',true,'avSi'+(o.peligro?' mal':'')]]);
  window.confirmarBorrar=(btn,fn,o={})=>{btn.onclick=async()=>{if(await preguntar(o.texto||'No se puede deshacer.',{titulo:o.titulo||'¿Borrar?',si:o.si||'Sí, borrar',no:o.no||'No, dejarlo',peligro:true}))fn()}};
  window.toast=(t,ms)=>{t=String(t);document.querySelectorAll('.toast').forEach(x=>x.remove());
    const e=document.createElement('div');e.className='toast'+(/^(⚠\S*\s*)?(Error|No se pud)/.test(t)?' mal':'');e.setAttribute('role','status');e.textContent=t;
    document.body.appendChild(e);setTimeout(()=>e.remove(),Math.max(3500,t.length*60,ms||0))};
  window.copiarAMano=(titulo,texto)=>abrir(titulo,'No se pudo copiar solo. Mantené apretado el texto y elegí “Copiar”.',String(texto),[['Listo',true,'avSi']]);
})();
