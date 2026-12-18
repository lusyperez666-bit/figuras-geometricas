import {FIGURAS,GRUPOS,COLORES,PALETAS,AMBIENTES,LENTES,PATRONES,INICIO,MISIONES,RETOS,OBRA,LIMITES,PASOS,SALTOS} from './datos.js';
import {pintar} from './motor.js';
import {viaje} from './viajes.js';
import {reconocer,progreso,iman} from './aprendizaje.js';

// ── Utilidades ───────────────────────────────────────────────────────────
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)], rad=Math.PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), clone=x=>structuredClone(x);
const giroRadial=(x,y)=>Math.atan2(y,x)/rad-90;
const polar=s=>({...s,x:s.r*Math.cos(s.a*rad),y:s.r*Math.sin(s.a*rad),giro:s.a-90});
const ahora=()=>performance.now()/1000;
const elegir=a=>a[Math.floor(Math.random()*a.length)];

// ── Lo mismo que en la versión de Python (config.py, interfaz.py, geometria.py) ──
const MAX_SEMILLAS=120, SIMETRIAS=[3,6,8,12], ANGULO_AUREO=137.50776405003785;
const GIROS=[['Quieto',0],['Lento',7],['Rápido',26]];
const REGLAS=['repetir','rotar','reflejar','escalar'];
const NOMBRES={repetir:'Repetir',rotar:'Rotar',reflejar:'Reflejar',escalar:'Escalar'};
const SUBTITULOS={repetir:'copias alrededor del centro',rotar:'cada copia gira un poco más',reflejar:'como un espejo en cada eje',escalar:'anillos que crecen'};
const NUMERO={repetir:'repeticiones',rotar:'angulo',reflejar:'eje',escalar:'escala'};
const ACENTO={repetir:'aqua',rotar:'rosa',reflejar:'mora',escalar:'oro'};
const COLOR_REGLA={repetir:'#66ebf2',rotar:'#ff66cc',reflejar:'#b894ff',escalar:'#ffca66'};
const PARA_NINOS={
  circulo:'Círculo: no tiene lados ni esquinas. Todos sus puntos están igual de lejos del centro.',
  triangulo:'Triángulo: 3 lados y 3 esquinas.',cuadrado:'Cuadrado: 4 lados iguales y 4 esquinas rectas.',
  rectangulo:'Rectángulo: 4 lados, iguales de dos en dos, y 4 esquinas rectas.',rombo:'Rombo: 4 lados iguales, como un cuadrado estirado.',
  pentagono:'Pentágono: 5 lados y 5 esquinas.',hexagono:'Hexágono: 6 lados, como las celdas de un panal.',
  octagono:'Octágono: 8 lados, como la señal de alto.',estrella:'Estrella: 5 puntas y 10 lados.',
  flor:'Flor: 6 pétalos iguales alrededor del centro.',corazon:'Corazón: su mitad izquierda es igual a la derecha, como en un espejo.',
  luna:'Luna: dos arcos de círculo. Su mitad de arriba es igual a la de abajo.',trapecio:'Trapecio: 4 lados; el de arriba y el de abajo son paralelos.',
  cometa:'Cometa: 4 lados, iguales de dos en dos, como un papalote.',ovalo:'Óvalo: una curva sin esquinas, como un círculo estirado. Tiene 2 ejes de simetría.',
  cruz:'Cruz: 12 lados iguales y 4 brazos, como el signo de más.',sol:'Sol: 12 rayos iguales alrededor del centro. Entre uno y otro hay 30°.',
  gota:'Gota: una punta arriba y una curva redonda abajo. Su mitad izquierda es igual a la derecha.',hoja:'Hoja: dos arcos de círculo iguales que se juntan en 2 puntas.',
  trebol:'Trébol: 3 hojas redondas iguales. Un tercio de vuelta lo deja igual.',copo:'Copo: 6 brazos iguales, como los copos de nieve. Entre uno y otro hay 60°.',
  mariposa:'Mariposa: 4 alas. Su mitad izquierda es el reflejo de la derecha.',caracol:'Caracol: una espiral. Mientras da una vuelta, su radio crece al doble.',
  rayo:'Rayo: 6 lados en zigzag. No tiene eje de simetría, pero media vuelta lo deja igual.'};
const FEMENINAS=['estrella','flor','luna','cometa','cruz','gota','hoja','mariposa'];
const EN_LA_NATURALEZA={2:'Dos partes iguales, una frente a otra: media vuelta cada una, como las aspas de una hélice de avión.',
  3:'Un aerogenerador tiene 3 aspas iguales: entre una y otra hay 120°.',4:'Norte, este, sur y oeste: los 4 puntos cardinales están a 90° uno de otro.',
  5:'Casi todas las estrellas de mar tienen 5 brazos iguales: entre uno y otro hay 72°.',6:'Los copos de nieve tienen 6 brazos: en el hielo, las moléculas de agua se ordenan en hexágonos.',
  8:'La rosa de los vientos completa tiene 8 rumbos (norte, noreste, este…): 45° entre uno y otro.',12:'La carátula de un reloj reparte la vuelta en 12 horas: entre una y otra hay 30°.'};
const PARTES_DE_VUELTA={2:'media vuelta',3:'un tercio de vuelta',4:'un cuarto de vuelta',5:'un quinto de vuelta',6:'un sexto de vuelta',8:'un octavo de vuelta',9:'un noveno de vuelta',10:'un décimo de vuelta',12:'un doceavo de vuelta'};

// Números como en Python: sin ceros de sobra (45, 0.5, 51.43) y con «≈» si hubo que redondear.
function num(v,d=2){let r=+(+v).toFixed(d);if(Object.is(r,-0)||r===0)r=0;return String(r).replace('-','−');}
const grados=v=>num(v)+'°';
const igual=(...vs)=>vs.every(v=>Math.abs(Math.round(v*100)/100-v)<1e-9)?'=':'≈';
function efectivo(c){return{n:c.repetir?c.repeticiones:1,angulo:c.rotar?c.angulo:0,escala:c.escalar?c.escala:1,reflejar:!!c.reflejar,eje:c.eje};}
const sinEscala=e=>Math.abs(e.escala-1)<1e-9;
function vueltas(c){const e=efectivo(c),v=e.n*e.angulo/360;return v>0&&Math.abs(v-Math.round(v))<1e-6?Math.round(v):0;}
function parteDeVuelta(a){if(a<=0)return'';const v=360/a;if(Math.abs(v-Math.round(v))>1e-6)return'';const n=Math.round(v);return n===1?'una vuelta entera':PARTES_DE_VUELTA[n]||`1/${n} de vuelta`;}
function razonDeEscala(e){let mejor=[1,1],err=Infinity;for(let q=1;q<=20;q++){const p=Math.round(e*q),d=Math.abs(e-p/q);if(d<err-1e-12){err=d;mejor=[p,q];}}const g=(a,b)=>b?g(b,a%b):a,k=g(...mejor);return`de ${mejor[1]/k} a ${mejor[0]/k}`;}
function escalaDicha(e){const n=(+e).toFixed(2).replace(/0+$/,'').replace(/\.$/,'');return Math.abs(e-1)<.005?['igual ','×1']:[e>1?'crece ':'se encoge ',`×${n}`];}
function ecuacionDeLaVuelta(c){const e=efectivo(c);if(e.n<2||e.angulo===0)return['360° ÷ veces = giro','Sin giro todavía'];
  if(vueltas(c)===1)return['360° ÷ veces = giro',`360° ÷ ${e.n} ${igual(360/e.n)} ${grados(360/e.n)}`];
  const t=e.n*e.angulo;return['veces × giro = total',`${e.n} × ${grados(e.angulo)} ${igual(e.angulo,t)} ${grados(t)}`];}
function enLaNaturaleza(c){const e=efectivo(c);
  if(e.n>=2&&e.angulo!==0&&!sinEscala(e))return'Girar y cambiar de tamaño a la vez dibuja una espiral, como la concha de un caracol.';
  if(e.n>=2&&vueltas(c)===1)return e.reflejar?`Un caleidoscopio hace esto con espejos: repite la misma imagen ${e.n} veces alrededor del centro.`:EN_LA_NATURALEZA[e.n]||`La vuelta entera, repartida en ${e.n} partes iguales: 360° ÷ ${e.n}.`;
  if(e.reflejar)return'Las alas de una mariposa son así: un lado es el reflejo del otro.';
  if(e.n>=2&&e.angulo!==0)return'Si las partes no llenan justo la vuelta, queda un hueco o se enciman: prueba a cerrarla.';
  return'Repite tu figura y hazla girar: así crecen las flores, los copos de nieve y las galaxias.';}
function explicarBreve(c,regla){const e=efectivo(c),n=e.n;
  if(regla==='repetir'){if(c.repetir&&n>1)return e.reflejar?`Cada figura aparece ${n} veces, y el espejo las duplica: ${2*n}.`:`Cada figura aparece ${n} veces.`;return e.reflejar?'Cada figura y su gemela del espejo.':'Cada figura aparece una sola vez.';}
  if(regla==='rotar'){if(!c.rotar||e.angulo===0)return'Sin giro: no dan la vuelta.';if(n<2)return c.repetir?'Sube las veces para verlas girar.':'Enciende Repetir para verlas girar.';
    const t=n*e.angulo,cuenta=`${n} × ${grados(e.angulo)} ${igual(e.angulo,t)} ${grados(t)}`,v=vueltas(c);
    if(v===1)return`${cuenta}: una vuelta completa.`;if(v>1)return`${cuenta}: ${v} vueltas completas.`;
    if(t<360)return`${cuenta}. Faltan ${grados(360-t)} para la vuelta.`;if(t<720)return`${cuenta}. Se pasa ${grados(t-360)} de la vuelta.`;
    return`${cuenta}. Son ${Math.floor(t/360)} vueltas y sobran ${grados(t%360)}.`;}
  if(regla==='reflejar')return c.reflejar?'Espejo: cada figura tiene una gemela del otro lado.':'Sin espejo.';
  if(regla==='escalar'){if(!c.escalar||sinEscala(e))return'Todas del mismo tamaño.';if(n<2)return c.repetir?'Sube las veces para ver cambiar el tamaño.':'Enciende Repetir para ver cambiar el tamaño.';
    return`Cada una es más ${e.escala<1?'chica':'grande'} que la anterior (${escalaDicha(e.escala).join('')}).`;}
  return'';}
function cuentaDeFiguras(c,colocadas){const e=efectivo(c),cada=e.n*(e.reflejar?2:1);if(!colocadas)return'Dibuja o pon una figura';
  const f=colocadas===1?'1 figura':`${colocadas} figuras`;return cada===1?`${f} de luz`:`${f} × ${cada} veces = ${colocadas*cada} figuras de luz`;}
function ejesDeSimetria(id){if(id==='circulo')return'infinitos ejes de simetría';const n=FIGURAS[id].ejes.length;return n===0?'ningún eje de simetría':n===1?'1 eje de simetría':`${n} ejes de simetría`;}
function dibujoPerfecto(id){const una=FEMENINAS.includes(id),dato=PARA_NINOS[id].split(': ')[1];return`Tu dibujo ya es ${una?'una':'un'} ${FIGURAS[id].nombre.toLowerCase()} perfect${una?'a':'o'}. ${dato[0].toUpperCase()}${dato.slice(1)}`;}

// ── Estado ───────────────────────────────────────────────────────────────
let S={semillas:INICIO.semillas.map(polar),codigo:clone(INICIO.codigo),ambiente:'noche',estelas:true,vivo:true,rotacion:0,version:1};
let figura='flor', color='duo', grupo=1, seleccion=-1, tamano=.16, mision=0, avanzado=false, guias=true, giro=0;
let tema='rotar', temaEn=-99, lente='', vistaFigura=null, dibujos=0, viajes=0, movidas=0, otroConsejo=0, ayudaIman='';
let modo='', inicio=0, nivel=3, pasos=0, camara=[0,0], vueltaFoco=null, completadas=new Set(), historial=[];
let ultimaVersion=-1, rotacionAntesObra=0;
let W=0,H=0,R=1,CX=0,CY=0,dpr=1, gesto=null, ultimo=0, reloj=0, avisoTimer;
const canvas=$('disco'),ctx=canvas.getContext('2d'),guia=$('guia'),gtx=guia.getContext('2d');
function texto(id,t){if($(id).textContent!==t)$(id).textContent=t;}
function aviso(t,seg=4.5){texto('aviso',t);$('aviso').hidden=false;document.body.classList.add('con-aviso');clearTimeout(avisoTimer);avisoTimer=setTimeout(()=>{$('aviso').hidden=true;document.body.classList.remove('con-aviso');},seg*1000);}
function recordar(){historial.push(clone(S));if(historial.length>50)historial.shift();}
function cambio(f){recordar();f();S.version++;actualizar();}
function boton(parent,label,fn){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;$(parent).append(b);return b;}
function pressed(el,on){el.setAttribute('aria-pressed',String(on));}
function enfocar(regla){tema=regla;temaEn=ahora();}

// ── Sonido (las mismas recetas que sonido.py: campana, cuerda, arpegio y acorde de fondo) ──
const DO4=440*2**(-9/12), ESCALA=[0,1].flatMap(o=>[0,2,4,7,9].map(s=>DO4*2**(o+s/12)));
const GRADO_FIGURA={triangulo:0,cuadrado:1,estrella:2,hexagono:3,flor:4};
let audio=null, maestro=null, fondo=null, sonido=false;
function notaDe(radio,fig){const lejos=clamp(radio/1.3,0,1),escalon=Math.min(5,Math.floor(lejos*6));return ESCALA[Math.min(escalon+(GRADO_FIGURA[fig]||0),9)];}
function nota(f,dur,forma,vol,despues=0){const t=audio.currentTime+despues,parciales=forma==='campana'?[[1,1,3],[2,.32,5],[3,.16,7],[4.2,.07,9]]:[[1,1,4],[2,.45,7],[3,.2,9]];
  const peso=parciales.reduce((a,p)=>a+p[1],0),ataque=forma==='cuerda'?.004:.012;
  for(const [m,p,caida] of parciales){if(f*m>18000)continue;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f*m;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*p/peso,t+ataque);g.gain.exponentialRampToValueAtTime(1e-4,t+Math.max(ataque+.01,dur*Math.min(1,3/caida+.3)));
    o.connect(g).connect(maestro);o.start(t);o.stop(t+dur+.05);}}
function silbido(entrando){const t=audio.currentTime,o=audio.createOscillator(),o2=audio.createOscillator(),g=audio.createGain(),[a,b]=entrando?[ESCALA[0],ESCALA[0]*4]:[ESCALA[0]*4,ESCALA[0]];
  for(const [os,m] of [[o,1],[o2,2]]){os.frequency.setValueAtTime(a*m,t);os.frequency.exponentialRampToValueAtTime(b*m,t+.7);}
  const g2=audio.createGain();g2.gain.value=.3;o2.connect(g2).connect(g);o.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.35);g.gain.linearRampToValueAtTime(0,t+.7);
  g.connect(maestro);o.start(t);o2.start(t);o.stop(t+.72);o2.stop(t+.72);}
function acordeDeFondo(){fondo=audio.createGain();fondo.gain.value=.05;fondo.connect(maestro);
  [[ESCALA[0]/2,1],[ESCALA[3]/2,.7],[ESCALA[0],.5],[ESCALA[2],.4],[ESCALA[3],.22]].forEach(([f,p],i)=>{
    for(const [df,lado,peso] of [[0,0,p],[(1+i%3)/8,-1,p*.22],[(1+i%3)/8,1,p*.22]]){const o=audio.createOscillator(),g=audio.createGain(),pan=audio.createStereoPanner();
      o.frequency.value=f+df;g.gain.value=peso/3;pan.pan.value=lado*.6;o.connect(g).connect(pan).connect(fondo);o.start();}});}
function sonar(que,dato){if(!sonido||!audio)return;
  if(que==='colocar'){const f=notaDe(dato.r,dato.figura);nota(f,1,'campana',.8*(ESCALA[0]/f)**.25);}
  else if(que==='regla'){const [a,b]=dato?[ESCALA[3],ESCALA[5]]:[ESCALA[5],ESCALA[3]];nota(a,.3,'cuerda',.42);nota(b,.45,'cuerda',.42,.12);}
  else if(que==='paso')nota(ESCALA[5]*2,.05,'cuerda',.5);
  else if(que==='logro')[ESCALA[5],ESCALA[7],ESCALA[8],ESCALA[5]*2].forEach((f,i)=>nota(f,i===3?1.5:.8,'campana',.45,i*.1));
  else if(que==='viaje')silbido(dato);}
async function alternarSonido(){try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();maestro=audio.createGain();maestro.gain.value=.22;maestro.connect(audio.destination);acordeDeFondo();}
  sonido=!sonido;if(sonido)await audio.resume();else await audio.suspend();pressed($('sonido'),sonido);}catch{aviso('El navegador no permite reproducir sonido.');}}

// ── Dibujitos (iconos) ───────────────────────────────────────────────────
const circ=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const iconos={pantalla:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',sonido:'M3 9h4l5-5v16l-5-5H3zM16 8q6 4 0 8',estelas:'M3 6h13M6 12h15M3 18h13',ajustes:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',forma:'M12 2l10 18H2z',lapiz:'M4 17l-1 4 4-1L21 6l-4-4z',infinito:'M12 12C3-2-5 23 6 17L18 7c11-6 3 19-6 5',giro:'M5 8a8 8 0 1 1-1 7M2 3v6h6',obra:'M5 3h14v18H5zM9 8l7 4-7 4z',cosmos:'M2 12h20M12 2v20M3 6q9 6 18 0M3 18q9-6 18 0',fractal:'M12 2l10 20H2zM12 12l5 10H7z',entrar:'M3 3h18v18H3zM7 7h10v10H7zM10 10h4v4h-4z',volver:'M9 4l-7 8 7 8M3 12h19',deshacer:'M8 4L2 10l6 6M3 10h11a7 7 0 0 1 0 14',limpiar:'M5 6h14M9 6V3h6v3M7 6l1 15h8l1-15',brillo:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',foto:'M3 7h4l2-3h6l2 3h4v14H3zM16 14a4 4 0 1 0-8 0 4 4 0 0 0 8 0',proyector:'M3 5h18v13H3zM8 22l4-4 4 4M8 9l8 4-8 3z',
  repetir:[0,60,120,180,240,300].map(a=>circ(12+8*Math.cos(a*rad),12+8*Math.sin(a*rad),1.8)).join('')+circ(12,12,.6),
  rotar:'M5 8a8 8 0 1 1-1 7M2 3v6h6M12 12l4-4',reflejar:'M12 2v3M12 8v3M12 14v3M12 20v2M9 6L3 12l6 6zM15 6l6 6-6 6z',
  escalar:circ(12,12,2.5)+circ(12,12,5.5)+circ(12,12,9),
  copo:'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 6l-2.5-2.5M12 6l2.5-2.5M12 18l-2.5 2.5M12 18l2.5 2.5',
  estrella_de_mar:'M12 2.5l2.4 7h7.3l-5.9 4.3 2.3 7L12 16.5l-6.1 4.3 2.3-7-5.9-4.3h7.3z',
  girasol:circ(12,12,3.5)+'M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22M4.9 4.9l3.2 3.2M15.9 15.9l3.2 3.2M4.9 19.1l3.2-3.2M15.9 8.1l3.2-3.2',
  caracol:'M12 12a1.5 1.5 0 0 1 3 0a3 3 0 0 1-6 0a4.5 4.5 0 0 1 9 0a6 6 0 0 1-12 0a7.5 7.5 0 0 1 15 0',
  mariposa:'M12 6v13M12 10C9.5 4 3 3.5 3.5 9s5.5 4 8.5 2M12 10c2.5-6 9-6.5 8.5-1s-5.5 4-8.5 2M12 12c-3 1-6.5 3-5 6.5s5-1.5 5-4M12 12c3 1 6.5 3 5 6.5s-5-1.5-5-4',
  reloj:circ(12,12,9)+'M12 7v5l3.5 2'};
const svg=(d,cls='')=>`<svg${cls?` class="${cls}"`:''} viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',svg(iconos[el.dataset.icon]||iconos.brillo)));
function dibujoDeFigura(id,conEjes){const f=FIGURAS[id],pts=f.puntos.map(([x,y])=>`${(x*9+12).toFixed(2)},${(12-y*9).toFixed(2)}`).join(' ');
  const ejes=conEjes?f.ejes.map(g=>{const c=Math.cos(g*rad)*11.5,s=Math.sin(g*rad)*11.5;return`<line class="eje" x1="${(12-c).toFixed(2)}" y1="${(12+s).toFixed(2)}" x2="${(12+c).toFixed(2)}" y2="${(12-s).toFixed(2)}"/>`;}).join(''):'';
  return`<svg viewBox="0 0 24 24" aria-hidden="true">${ejes}<polygon points="${pts}"/></svg>`;}

// ── Figuras ──────────────────────────────────────────────────────────────
function biblioteca(){$('figuras').replaceChildren();all('[data-grupo]').forEach(b=>pressed(b,+b.dataset.grupo===grupo));$('figuras').classList.toggle('naturaleza',grupo===1);
  for(const id of GRUPOS[grupo][1]){let b=boton('figuras',FIGURAS[id].nombre,()=>elegirFigura(id));pressed(b,id===figura);b.insertAdjacentHTML('afterbegin',dibujoDeFigura(id,false));}}
function elegirFigura(id){
  // Con una figura seleccionada, el botón la CAMBIA a esa figura; si no, la figura queda lista para ponerla.
  if(seleccion>=0&&S.semillas[seleccion]){cambio(()=>{const {puntos,...resto}=S.semillas[seleccion];S.semillas[seleccion]={...resto,figura:id};});vistaFigura={figura:id,t:ahora()};}
  else aviso(`${FIGURAS[id].nombre}: toca dentro del círculo para ponerla.`,4);
  figura=id;biblioteca();}
all('[data-grupo]').forEach(b=>b.onclick=()=>{const nuevo=+b.dataset.grupo;if(nuevo!==grupo){grupo=nuevo;sonar('paso');}biblioteca();});

// ── Ambiente y colores ───────────────────────────────────────────────────
for(const a of AMBIENTES){let b=boton('ambientes','',()=>{S.ambiente=a.clave;ambiente();sonar('paso');});b.title=a.nombre;b.setAttribute('aria-label',a.nombre);b.dataset.ambiente=a.clave;b.style.setProperty('--tono',a.acento);}
function ambiente(){let a=AMBIENTES.find(a=>a.clave===S.ambiente);for(const [k,v]of Object.entries({fondo:a.fondo,nube:a.nube[0],otra:a.nube[1],amb:a.acento}))document.documentElement.style.setProperty('--'+k,v);all('[data-ambiente]').forEach(b=>pressed(b,b.dataset.ambiente===S.ambiente));}
for(const [id,c]of Object.entries({...COLORES,...PALETAS})){let pal=id in PALETAS,b=boton(pal?'paletas':'colores',pal?c.nombre:'',()=>cambio(()=>{color=id;if(seleccion>=0&&S.semillas[seleccion])S.semillas[seleccion].color=id;}));b.dataset.color=id;b.title=c.nombre;b.setAttribute('aria-label',c.nombre);b.style.setProperty('--tono',c.arcoiris||id==='infinito'?'conic-gradient(#ff2d9b,#ffc65a,#7dff7a,#19e8e0,#4f8cff,#b57bff,#ff2d9b)':`linear-gradient(120deg,${c.tonos.length>1?c.tonos.join(','):c.tonos[0]+','+c.tonos[0]})`);if(pal)b.insertAdjacentHTML('afterbegin',`<i style="background:linear-gradient(90deg,${c.tonos.join(',')})"></i>`);}

// ── Transformaciones ─────────────────────────────────────────────────────
for(const n of SIMETRIAS){let b=boton('simetrias',String(n),()=>simetria(n));b.dataset.simetria=n;b.setAttribute('aria-label',`Simetría de ${n}: ${grados(360/n)}`);b.insertAdjacentHTML('beforeend',`<small>${grados(360/n)}</small>`);}
function ajustar(val,v){const c=S.codigo,L=LIMITES;
  // Girar o escalar no se nota sin copias: si Repetir está apagado, se enciende.
  if((val==='angulo'||val==='escala')&&(!c.repetir||c.repeticiones<2)){c.repetir=true;if(c.repeticiones<2)c.repeticiones=8;aviso('Repetir se encendió también: sin copias no hay nada que mover.');}
  if(val==='repeticiones'){c.repeticiones=Math.round(clamp(v,...L.repeticiones));c.repetir=true;}
  if(val==='angulo'){c.angulo=clamp(v,...L.angulo);c.rotar=true;}
  if(val==='escala'){c.escala=+clamp(v,...L.escala).toFixed(4);c.escalar=true;}
  if(val==='eje'){c.eje=((v%180)+180)%180;c.reflejar=true;}}
function simetria(n){cambio(()=>{lente='';ajustar('repeticiones',n);ajustar('angulo',360/n);});sonar('regla',true);enfocar('rotar');actualizar();}
function alternarRegla(regla){cambio(()=>{const c=S.codigo,encender=!c[regla];
    if(encender&&regla==='repetir'&&c.repeticiones<2)c.repeticiones=8;
    if(encender&&regla==='escalar'&&Math.abs(c.escala-1)<1e-9)c.escala=.9;
    if(encender&&(regla==='rotar'||regla==='escalar')&&(!c.repetir||c.repeticiones<2)){c.repetir=true;if(c.repeticiones<2)c.repeticiones=8;aviso(`Repetir se encendió también: sin copias no hay nada que ${regla==='rotar'?'girar':'escalar'}.`);}
    c[regla]=encender;
    // En el modo sencillo, al encender el giro la vuelta queda completa.
    if(!avanzado&&(regla==='rotar'||regla==='repetir')&&c.rotar&&c.repetir&&c.repeticiones>=2&&vueltas(c)===0)c.angulo=360/c.repeticiones;});
  sonar('regla',!!S.codigo[regla]);enfocar(regla);actualizar();}
function paso(regla,sentido){const val=NUMERO[regla];cambio(()=>{const c=S.codigo,cerraba=!avanzado&&val==='repeticiones'&&c.rotar&&vueltas(c)===1;
    ajustar(val,c[val]+sentido*SALTOS[val]);if(cerraba&&c.repeticiones>=2)c.angulo=360/c.repeticiones;});
  sonar('paso');enfocar(regla);actualizar();}
for(const regla of REGLAS){const val=NUMERO[regla],card=document.createElement('div');card.className='tarjeta';card.id='regla-'+regla;card.style.setProperty('--ac',`var(--${ACENTO[regla]})`);
  const controles=regla==='reflejar'
    ?`<div class="pasos ejes">${[0,45,90,135].map(g=>`<button type="button" data-eje="${g}" aria-label="Espejo a ${g}°"><svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(${-g} 12 12)"><path class="espejo" d="M2 12h20"/><path d="M8 7.5l-3 2.5h3zM16 7.5l3 2.5h-3zM8 16.5l-3-2.5h3zM16 16.5l3-2.5h-3z"/></g></svg></button>`).join('')}</div>`
    :`<div class="pasos"><button type="button" aria-label="Menos ${NOMBRES[regla]}">−</button><div class="valor"><output></output><small class="parte"></small></div><button type="button" aria-label="Más ${NOMBRES[regla]}">+</button></div>`;
  card.innerHTML=`<button type="button" class="interruptor" aria-pressed="false">${svg(iconos[regla],'picto')}<span>${NOMBRES[regla]}<small>${SUBTITULOS[regla]}</small></span><i aria-hidden="true"></i></button>${controles}<input type="range" aria-label="${NOMBRES[regla]}" min="${LIMITES[val][0]}" max="${LIMITES[val][1]}" step="${PASOS[val]}">`;
  $('tarjetas').append(card);
  card.querySelector('.interruptor').onclick=()=>alternarRegla(regla);
  if(regla==='reflejar')card.querySelectorAll('[data-eje]').forEach(b=>b.onclick=()=>{cambio(()=>ajustar('eje',+b.dataset.eje));enfocar('reflejar');actualizar();});
  else card.querySelectorAll('.pasos button').forEach((b,i)=>b.onclick=()=>paso(regla,i?1:-1));
  card.querySelector('input').onchange=e=>{cambio(()=>ajustar(val,+e.target.value));enfocar(regla);actualizar();};}
// «Cerrar la vuelta» solo en «Más controles» (en Python, el modo sencillo no lo tiene).
const cerrar=document.createElement('button');cerrar.className='eje solo-avanzado';cerrar.type='button';cerrar.textContent='Cerrar la vuelta';
cerrar.onclick=()=>{if(S.codigo.repeticiones>=2){cambio(()=>{S.codigo.repetir=true;ajustar('angulo',360/S.codigo.repeticiones);});enfocar('rotar');actualizar();}};$('regla-rotar').append(cerrar);

// ── Lentes de la naturaleza y giro cósmico ───────────────────────────────
for(const l of LENTES){let b=boton('lentes','',()=>{cambio(()=>Object.assign(S.codigo,clone(l.codigo)));lente=l.clave;sonar('regla',true);enfocar(S.codigo.rotar&&S.codigo.repeticiones>1?'rotar':'reflejar');actualizar();});
  b.dataset.lente=l.clave;b.innerHTML=`${svg(iconos[l.clave]||iconos.brillo)}<span>${l.nombre}</span>`;}
$('giro').onclick=()=>{giro=(giro+1)%GIROS.length;actualizar();};
for(const p of PATRONES)boton('patrones',p.nombre,()=>cambio(()=>cargar(p)));
function cargar(p){S.codigo=clone(p.codigo);S.semillas=p.semillas.map(polar);seleccion=-1;}

// ── Misión ───────────────────────────────────────────────────────────────
const listaDeMisiones=()=>avanzado?RETOS:MISIONES, claveDeMision=i=>(avanzado?'r':'m')+i;
$('otra').onclick=()=>{const lista=listaDeMisiones();let sig=(mision+1)%lista.length;
  for(let s=1;s<=lista.length;s++){const k=(mision+s)%lista.length;if(!completadas.has(claveDeMision(k))){sig=k;break;}}mision=sig;sonar('paso');actualizar();};
$('pista').onclick=()=>aviso(listaDeMisiones()[mision].pista,9);
$('mas').onclick=()=>{avanzado=!avanzado;document.body.classList.toggle('avanzado',avanzado);$('extras').hidden=!avanzado;$('mas').setAttribute('aria-expanded',avanzado);texto('mas-texto',avanzado?'Menos controles':'Más controles');mision=0;actualizar();};
$('tamano').max=LIMITES.tamano[1];
$('tamano').oninput=e=>{tamano=clamp(+e.target.value,...LIMITES.tamano);texto('medida',tamano.toFixed(2));};$('tamano').onchange=()=>{if(seleccion>=0)cambio(()=>S.semillas[seleccion].tamano=tamano);};

// ── Botones de arriba y acciones ─────────────────────────────────────────
$('estelas').onclick=()=>{S.estelas=!S.estelas;pressed($('estelas'),S.estelas);};$('animacion').onclick=()=>{S.vivo=!S.vivo;pressed($('animacion'),S.vivo);};$('guias').onclick=()=>{guias=!guias;pressed($('guias'),guias);};
$('deshacer').onclick=()=>{if(historial.length){S=historial.pop();S.version++;seleccion=-1;actualizar();ambiente();}};
$('limpiar').onclick=()=>{if(S.semillas.length)cambio(()=>{S.semillas=[];seleccion=-1;});};
$('sorpresa').onclick=sorpresa;
function sorpresa(){
  // Un patrón al azar, siempre bonito y con una regla que se puede leer (como estado.sorpresa en Python).
  cambio(()=>{const c=S.codigo,copias=elegir([5,6,8,8,10,12]);
    Object.assign(c,{repetir:true,repeticiones:copias,rotar:true,angulo:360/copias,reflejar:Math.random()<.35,eje:elegir([0,45,90,135]),escalar:Math.random()<.4,profundidad:0});
    c.escala=c.escalar?elegir([.88,.92,.95]):1;
    const sueltos=Object.keys(COLORES).sort(()=>Math.random()-.5);
    const colores=Math.random()<.65?[elegir(Object.keys(PALETAS))]:sueltos.slice(0,elegir([2,3]));
    const figuras=Object.keys(FIGURAS),cuantas=3+Math.floor(Math.random()*3);let a=Math.random()*360;S.semillas=[];
    for(let i=0;i<cuantas;i++){const r=.2+.72*(i+.2+Math.random()*.6)/5;a+=ANGULO_AUREO+(Math.random()*24-12);
      S.semillas.push(polar({figura:elegir(figuras),color:colores[i%colores.length],r,a,tamano:(.09+Math.random()*.11)*(.7+r*.6)}));}
    color=S.semillas.at(-1).color;figura=S.semillas.at(-1).figura;seleccion=-1;});
  sonar('logro');biblioteca();}
$('quitar').onclick=()=>{if(seleccion>=0)cambio(()=>{S.semillas.splice(seleccion,1);seleccion=-1;});};
$('tam').onclick=()=>{if(seleccion>=0)cambio(()=>S.semillas[seleccion].tamano=S.semillas[seleccion].tamano>=LIMITES.tamano[1]?LIMITES.tamano[0]:clamp(S.semillas[seleccion].tamano+SALTOS.tamano,...LIMITES.tamano));};
$('foto').onclick=()=>canvas.toBlob(blob=>{if(!blob)return aviso('No se pudo guardar la foto.');let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='mi-obra-geometrica.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);aviso('Tu foto se guardó.');},'image/png');
$('completa').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else aviso('Usa el menú de tu navegador para ampliar la pantalla.');}catch{aviso('No se pudo abrir la pantalla completa.');}};
$('sonido').onclick=alternarSonido;
$('cosmo').onclick=()=>{otroConsejo++;sonar('paso');consejo();};

// ── La pizarra: «lo que acaba de pasar» ─────────────────────────────────
let ultimaPizarra='';
function pizarra(){const c=S.codigo,t=ahora();let fig=null;
  if(vistaFigura&&t-vistaFigura.t<9&&vistaFigura.t>=temaEn&&FIGURAS[vistaFigura.figura])fig=vistaFigura.figura;
  const l=LENTES.find(q=>q.clave===lente);let dibujo,rotulo='',cuenta='',clase='',detalle='',pie;
  if(fig){dibujo=dibujoDeFigura(fig,true);clase='nombre';cuenta=FIGURAS[fig].nombre;const d=PARA_NINOS[fig].split(': ')[1];detalle=d[0].toUpperCase()+d.slice(1);pie=`Líneas punteadas: ${ejesDeSimetria(fig)}.`;}
  else{dibujo=`<svg viewBox="0 0 24 24" aria-hidden="true" style="color:${COLOR_REGLA[tema]}"><path d="${iconos[tema]}"/></svg>`;
    if(tema==='repetir'||tema==='rotar'||l){const [general,tuya]=ecuacionDeLaVuelta(c),g=general.split(' '),n=tuya.split(' ');clase=vueltas(c)===1?'cierra':'';
      if(g.length===5&&n.length===5){clase+=' alineada';cuenta=n.map((q,i)=>`<span class="tok"${i!==1&&i!==3&&g[i]!==q?` data-r="${g[i]}"`:''}>${q}</span>`).join(' ');}
      else{rotulo='Lo que acaba de pasar';cuenta=tuya;}
      detalle=l?l.dato:enLaNaturaleza(c);}
    else{rotulo='Lo que acaba de pasar';clase='frase';cuenta=explicarBreve(c,tema);detalle=enLaNaturaleza(c);}
    pie=cuentaDeFiguras(c,S.semillas.length);}
  const clave=[dibujo,rotulo,cuenta,clase,detalle,pie].join('|');if(clave===ultimaPizarra)return;ultimaPizarra=clave;
  $('dibujo').innerHTML=dibujo;texto('tema',rotulo);$('tema').hidden=!rotulo;$('cuenta').className=clase;
  if(cuenta.includes('<span'))$('cuenta').innerHTML=cuenta;else $('cuenta').textContent=cuenta;texto('detalle',detalle);texto('total',pie);
  $('pizarra').classList.remove('entra');void $('pizarra').offsetWidth;$('pizarra').classList.add('entra');}

// ── El consejo de Cosmo (cambia cada 9 segundos; tocarlo da otro) ────────
function consejo(){const c=S.codigo;let lista;
  if(!S.semillas.length)lista=['Dibuja con tu dedo dentro del círculo de luz.','Elige una figura y toca el círculo para ponerla.'];
  else{lista=[];if(!dibujos)lista.push('Dibuja un triángulo o un corazón: se vuelve una figura perfecta.');
    if(!c.reflejar)lista.push('Enciende «Reflejar»: cada figura tendrá una gemela.');
    if(!(c.repetir&&c.repeticiones===6))lista.push('Toca el 6 en Simetría: así se forma un copo de nieve.');
    if(!giro)lista.push('Toca «Giro» y todo tu patrón bailará.');
    if(!viajes)lista.push('Toca «Entrar» y viaja al centro de tu patrón.');
    lista.push('Toca «Fractal»: tus reglas se repiten sin fin.');
    if(color!=='infinito')lista.push('Prueba el color arcoíris: cada copia toma otro tono de la seda.');
    if(lente!=='girasol')lista.push('Toca «Girasol»: así acomoda sus semillas.');
    if(!movidas)lista.splice(Math.min(1,lista.length),0,'Arrastra una figura con tu dedo: todas sus copias la siguen.');
    lista.push('¿Son dos? Dibujen a la vez, cada quien con su dedo.','Toca una figura que ya pusiste: cámbiala, agrándala o quítala.','¿No te gustó? «Deshacer» lo quita: nada se rompe.','Toca «Sorpresa» y sale un patrón nuevo.','¿Te gusta? Toca «Foto» para guardar tu obra.');}
  texto('consejo',lista[(Math.floor(ahora()/9)+otroConsejo)%lista.length]);}

// ── Actualizar la pantalla ───────────────────────────────────────────────
function actualizar(){const c=S.codigo;
  for(const regla of REGLAS){const card=$('regla-'+regla),on=!!c[regla];card.classList.toggle('activa',on);card.classList.toggle('apagada',!on);card.classList.toggle('foco',tema===regla);pressed(card.querySelector('.interruptor'),on);
    if(regla==='reflejar')card.querySelectorAll('[data-eje]').forEach(b=>pressed(b,Math.abs(c.eje-+b.dataset.eje)<.5));
    else{let html;if(regla==='repetir')html=`<b>${c.repeticiones}</b> ${c.repeticiones===1?'vez':'veces'}`;
      else if(regla==='rotar')html=`gira <b>${grados(c.angulo)}</b>`;else{const [t,n]=escalaDicha(c.escala);html=`${t}<b>${n}</b>`;}
      card.querySelector('output').innerHTML=html;
      card.querySelector('.parte').textContent=regla==='rotar'?parteDeVuelta(c.angulo):regla==='escalar'?(c.escala<1?'cada una más chica':c.escala>1?'cada una más grande':'todas iguales'):'';}
    card.querySelector('input').value=c[NUMERO[regla]];}
  const cerrada=c.repetir&&c.rotar&&vueltas(c)===1;
  all('[data-simetria]').forEach(b=>pressed(b,cerrada&&c.repeticiones===+b.dataset.simetria));all('[data-color]').forEach(b=>pressed(b,b.dataset.color===color));
  all('[data-lente]').forEach(b=>pressed(b,b.dataset.lente===lente));
  texto('giro-texto',`Giro: ${GIROS[giro][0]}`);pressed($('giro'),giro>0);
  const lista=listaDeMisiones(),m=lista[mision],p=progreso(S,mision,avanzado),clave=claveDeMision(mision);
  if(p.cumplida&&!completadas.has(clave)){completadas.add(clave);aviso(`¡${avanzado?'Reto logrado':'Misión lograda'}: ${m.titulo}! ${m.dato}`,10);sonar('logro');}
  const lograda=completadas.has(clave),porc=lograda?100:p.porcentaje;
  texto('reto',`${lograda?'Lograda':avanzado?'Reto':'Misión'} ${mision+1} de ${lista.length} · ${m.titulo}`);texto('objetivo',m.mision);
  $('avance').value=porc;texto('porc',`${porc} %`);$('mision').classList.toggle('lograda',lograda);
  $('puntos').innerHTML=lista.map((_,i)=>`<i class="${i===mision?'ahora ':''}${completadas.has(claveDeMision(i))?'hecho':''}"></i>`).join('');
  $('vivo').hidden=porc>0&&!lograda;
  $('deshacer').disabled=!historial.length;$('limpiar').disabled=!S.semillas.length;
  pizarra();consejo();}

// ── Viajes: Mi obra, Cosmos, Fractal, Entrar y Proyectar ─────────────────
function entrar(m){if(!S.semillas.length){aviso('Primero coloca una figura o dibuja en el círculo.');return;}vueltaFoco=document.activeElement;modo=m;rotacionAntesObra=S.rotacion;inicio=performance.now()/1000;nivel=3;pasos=0;camara=[0,0];seleccion=-1;
  if(m!=='proyectar'){viajes++;sonar('viaje',true);}else{sonar('logro');aviso('Tu obra, en grande. Toca «Mostrar controles» para seguir creando.',6);}
  document.body.classList.add('inmersion');$('viaje').hidden=m==='proyectar';$('proyeccion').hidden=m!=='proyectar';$('cartel').hidden=m==='proyectar';$('tiempo').hidden=m!=='obra';$('nivel').hidden=!['fractal','entrar'].includes(m);$('centrar').hidden=m!=='cosmos';
  texto('indicacion',m==='cosmos'?'Arrastra para viajar por el mundo curvo':m==='fractal'?'Explora los niveles':m==='entrar'?'Avanza hacia el interior':m==='obra'?'Mi obra · 35 segundos':'');(m==='proyectar'?$('cerrarMuro'):$('salir')).focus();dimension();}
function salir(){if(modo&&modo!=='proyectar')sonar('viaje',false);if(modo==='obra')S.rotacion=rotacionAntesObra;modo='';document.body.classList.remove('inmersion');for(const id of ['viaje','cartel','proyeccion'])$(id).hidden=true;dimension();actualizar();vueltaFoco?.focus();}
all('[data-viaje]').forEach(b=>b.onclick=()=>entrar(b.dataset.viaje));$('salir').onclick=salir;$('proyectar').onclick=()=>entrar('proyectar');$('cerrarMuro').onclick=salir;$('centrar').onclick=()=>camara=[0,0];
$('bajar').onclick=()=>modo==='fractal'?nivel=clamp(nivel-1,1,5):pasos=clamp(pasos-1,0,16);$('subir').onclick=()=>modo==='fractal'?nivel=clamp(nivel+1,1,5):pasos=clamp(pasos+1,0,16);

// Atajos del teclado (los mismos que en Python).
document.addEventListener('keydown',e=>{if(e.target.closest?.('input'))return;
  if(modo){if(e.key==='Escape'||modo!=='proyectar')salir();return;}
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();$('deshacer').click();return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(k==='z')$('deshacer').click();else if(/^[1-9]$/.test(k))elegirFigura(Object.keys(FIGURAS)[+k-1]);
  else if(k==='e')$('estelas').click();else if(k==='s')$('foto').click();else if(k==='f')$('completa').click();
  else if(k==='n')$('sonido').click();else if(k==='m')$('mas').click();else if(k==='g'&&avanzado)$('guias').click();});

// ── El disco ─────────────────────────────────────────────────────────────
function dimension(){const b=canvas.getBoundingClientRect();W=b.width;H=b.height;dpr=Math.min(devicePixelRatio||1,2);for(const c of [canvas,guia]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);}R=Math.max(1,Math.min(W,H)*(modo?.46:.415));CX=W/2;CY=H/2;}
new ResizeObserver(dimension).observe($('area'));
function punto(e){let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left-CX)/R,y=-(e.clientY-b.top-CY)/R;if(!modo){let a=-S.rotacion*rad;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];}return[x,y];}
canvas.onpointerdown=e=>{if(gesto)return;let p=punto(e);if(Math.hypot(...p)>1&&!modo)return;canvas.setPointerCapture(e.pointerId);let hit=-1;
  if(!modo){for(let i=S.semillas.length-1;i>=0;i--)if(Math.hypot(p[0]-S.semillas[i].x,p[1]-S.semillas[i].y)<Math.max(.06,S.semillas[i].tamano*.42)){hit=i;break;}}
  gesto={id:e.pointerId,start:p,last:p,points:[p],hit,moved:false};ayudaIman='';
  if(hit>=0){seleccion=hit;color=S.semillas[hit].color;if(FIGURAS[S.semillas[hit].figura]&&!S.semillas[hit].puntos)vistaFigura={figura:S.semillas[hit].figura,t:ahora()};actualizar();}};
canvas.onpointermove=e=>{if(!gesto||gesto.id!==e.pointerId)return;let p=punto(e),dx=p[0]-gesto.last[0],dy=p[1]-gesto.last[1];
  if(Math.hypot(p[0]-gesto.start[0],p[1]-gesto.start[1])>.025&&!gesto.moved){gesto.moved=true;if(!modo)recordar();}
  if(modo==='cosmos'){camara[0]=clamp(camara[0]-dx,-.9,.9);camara[1]=clamp(camara[1]-dy,-.9,.9);}else if(modo==='entrar')pasos=clamp(pasos-dy*3,0,16);
  else if(!modo&&gesto.moved){if(gesto.hit>=0){let snap=iman(S,gesto.hit,...p);Object.assign(S.semillas[gesto.hit],{x:clamp(snap.x,-1,1),y:clamp(snap.y,-1,1)});S.version++;
      if(snap.ayuda&&snap.ayuda!==ayudaIman)aviso(snap.ayuda,1.6);ayudaIman=snap.ayuda||'';}
    else if(gesto.points.length<1000)gesto.points.push(p);}
  gesto.last=p;};
function terminar(e){if(!gesto||gesto.id!==e.pointerId)return;let g=gesto;gesto=null;if(modo)return;
  if(g.hit>=0){if(g.moved)movidas++;S.version++;actualizar();return;}
  if(S.semillas.length>=MAX_SEMILLAS)return aviso('El espacio está lleno de figuras. Deshaz o borra para seguir.');
  let semilla=g.moved?reconocer(g.points):{figura,x:g.start[0],y:g.start[1],tamano,giro:giroRadial(g.start[0],g.start[1])};
  if(semilla){if(!g.moved)recordar();S.semillas.push({...semilla,color});seleccion=S.semillas.length-1;S.version++;
    if(!semilla.puntos&&FIGURAS[semilla.figura]){vistaFigura={figura:semilla.figura,t:ahora()};if(g.moved){dibujos++;aviso(dibujoPerfecto(semilla.figura),6);}}
    sonar('colocar',{r:Math.hypot(semilla.x,semilla.y),figura:semilla.figura});actualizar();}}
canvas.onpointerup=terminar;canvas.onpointercancel=()=>{gesto=null;};canvas.onwheel=e=>{if(modo==='entrar'){e.preventDefault();pasos=clamp(pasos+e.deltaY*.004,0,16);}};

// Las guías del disco, como en motor.py: el aro fino, el dial (marcas cada 5°, 15° y 45°) y, al tocar una regla, su dibujo.
function polarXY(g,r){return[Math.cos(g*rad)*r,Math.sin(g*rad)*r];}
function trazos(lineas,color,ancho){gtx.strokeStyle=color;gtx.lineWidth=ancho/R;gtx.beginPath();for(const [a,b] of lineas){gtx.moveTo(...a);gtx.lineTo(...b);}gtx.stroke();}
function aro(r,color,ancho=1){gtx.strokeStyle=color;gtx.lineWidth=ancho/R;gtx.beginPath();gtx.arc(0,0,r,0,Math.PI*2);gtx.stroke();}
function dibujarGuias(){gtx.setTransform(dpr,0,0,dpr,0,0);gtx.clearRect(0,0,W,H);if(modo)return;
  gtx.save();gtx.translate(CX,CY);gtx.scale(R,-R);
  const c=efectivo(S.codigo),todas=[],cada15=[],cada45=[];
  if(avanzado&&guias)for(const r of [.25,.5,.75])aro(r,'rgba(255,255,255,.07)',.8);
  aro(1,'rgba(255,255,255,.42)',1);
  for(let g=0;g<360;g+=5)(g%45===0?cada45:g%15===0?cada15:todas).push(g);
  trazos(todas.map(g=>[polarXY(g,1.012),polarXY(g,1.026)]),'rgba(255,255,255,.16)',.8);
  trazos(cada15.map(g=>[polarXY(g,1.012),polarXY(g,1.045)]),'rgba(255,255,255,.32)',.9);
  trazos(cada45.map(g=>[polarXY(g,1.012),polarXY(g,1.075)]),'rgba(255,255,255,.55)',1);
  // Cada objeto de una regla aparece mientras se toca esa regla (en «Más controles», siempre).
  const vista=r=>(avanzado&&guias)||(tema===r&&ahora()-temaEn<8);
  const ultima=S.semillas.at(-1),base=(ultima&&Math.hypot(ultima.x,ultima.y)>.03?Math.atan2(ultima.y,ultima.x)/rad:90)+(S.rotacion||0);
  if(c.n>1&&vista('repetir')){gtx.fillStyle='rgba(140,240,246,.8)';for(let k=0;k<c.n;k++){const [x,y]=polarXY(base+k*c.angulo,Math.min(c.escala**k,1.3)*1.06);gtx.beginPath();gtx.arc(x,y,2.4/R,0,Math.PI*2);gtx.fill();}}
  if(vista('rotar')||vista('repetir')){gtx.fillStyle='rgba(180,220,255,.8)';gtx.beginPath();gtx.arc(0,0,2/R,0,Math.PI*2);gtx.fill();}
  if(c.n>1&&c.angulo!==0&&vista('rotar')){
    for(let k=c.n-1;k>=0;k--)trazos([[polarXY(base+k*c.angulo,k<=1?.9:.95),polarXY(base+k*c.angulo,1)]],`rgba(255,140,214,${k===0?.8:k===1?.6:.2})`,1.2);
    const barrido=c.angulo,pasosArco=Math.max(6,Math.ceil(barrido/3)),radio=1.12;gtx.strokeStyle='rgba(255,140,214,.9)';gtx.lineWidth=1.4/R;gtx.beginPath();
    for(let i=0;i<=pasosArco;i++){const p=polarXY(base+barrido*i/pasosArco,radio);i?gtx.lineTo(...p):gtx.moveTo(...p);}gtx.stroke();
    trazos([base,base+barrido].map(g=>[polarXY(g,1),polarXY(g,radio+.015)]),'rgba(255,140,214,.7)',1);
    gtx.save();const [tx,ty]=polarXY(base+barrido/2,radio+.09);gtx.scale(1/R,-1/R);gtx.fillStyle='#ffd0ef';gtx.font=`${Math.max(12,R*.06)}px Mono,monospace`;gtx.textAlign='center';gtx.textBaseline='middle';gtx.fillText(grados(barrido),tx*R,-ty*R);gtx.restore();}
  if(c.reflejar&&vista('reflejar')){const g=c.eje+(S.rotacion||0);gtx.setLineDash([.03,.025]);trazos([[polarXY(g,-1),polarXY(g,1)]],'rgba(200,175,255,.75)',1.2);gtx.setLineDash([]);}
  if(c.n>1&&!sinEscala(c)&&vista('escalar')){const radios=[];for(let k=1;k<c.n;k++)radios.push(c.escala**k);const elegidos=new Set([0,1,2,3].map(i=>Math.round(i*(radios.length-1)/3)));
    for(const i of elegidos)if(radios[i]<=1)aro(radios[i],'rgba(255,214,140,.22)',.8);}
  if(gesto&&gesto.hit<0&&gesto.moved){gtx.rotate((S.rotacion||0)*rad);gtx.strokeStyle='#ffffff';gtx.lineWidth=1.5/R;gtx.beginPath();gesto.points.forEach(([x,y],i)=>i?gtx.lineTo(x,y):gtx.moveTo(x,y));gtx.stroke();}
  gtx.restore();}

function render(ms){let t=ms/1000,dt=Math.min(.05,t-ultimo||0);ultimo=t;const velocidad=GIROS[giro][1];if(S.vivo){reloj+=dt;S.rotacion=(S.rotacion+velocidad*dt)%360;}
  ctx.setTransform(dpr,0,0,dpr,0,0);const conservar=S.estelas&&!modo&&S.version===ultimaVersion&&velocidad!==0;
  // El disco no tiene fondo propio (como en Python): con «Estelas», lo de antes se apaga despacio.
  if(conservar){ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,0,W,H);ctx.restore();}else ctx.clearRect(0,0,W,H);
  ultimaVersion=S.version;ctx.save();ctx.translate(CX,CY);ctx.scale(R,-R);ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.clip();
  let edad=t-inicio,op={modo,radio:R*dpr,tiempo:edad,nivel,pasos,camara,auto:modo==='obra'},dato;
  if(modo==='obra'){let tramos=[['figura',OBRA.tu_figura],['entrar',OBRA.hacia_adentro],['fractal',OBRA.sin_fin],['cosmos',OBRA.mundo_curvo],['cierre',OBRA.cierre]],local=edad,actual='cierre';for(const [m,d]of tramos){actual=m;if(local<d)break;local-=d;}op.modo=actual;op.tiempo=local;op.pasos=OBRA.pasos*clamp(local/OBRA.hacia_adentro,0,1);op.nivel=OBRA.niveles;if(['entrar','fractal','cosmos'].includes(actual))dato=viaje(ctx,S,reloj,op);else{pintar(ctx,S,reloj,{radio:R*dpr,trazo:actual==='figura'?clamp(local/3,0,1):1});dato={titulo:actual==='figura'?'Tu figura':'Tu obra',cuenta:actual==='figura'?'Todo empieza con tu dibujo':'El infinito nace de una regla',detalle:'Laboratorio de códigos geométricos'};}document.querySelector('#cartel h2').textContent=dato.titulo;document.querySelector('#cartel p').textContent=dato.cuenta;document.querySelector('#cartel span').textContent=dato.detalle;$('tiempo').style.transform=`scaleX(${clamp(edad/35,0,1)})`;if(edad>=35)salir();}
  else if(['cosmos','fractal','entrar'].includes(modo))dato=viaje(ctx,S,reloj,op);else pintar(ctx,S,reloj,{radio:R*dpr});
  ctx.restore();dibujarGuias();
  $('edicion').hidden=modo!==''||seleccion<0||!S.semillas[seleccion];const s=S.semillas[seleccion];
  if(s&&!modo){let a=S.rotacion*rad,x=s.x*Math.cos(a)-s.y*Math.sin(a),y=s.x*Math.sin(a)+s.y*Math.cos(a),r=Math.max(24,s.tamano*R);Object.assign($('edicion').style,{left:(CX+x*R-r)+'px',top:(CY-y*R-r)+'px',width:2*r+'px',height:2*r+'px'});
    texto('etiqueta',FIGURAS[s.figura]&&!s.puntos?`${FIGURAS[s.figura].nombre} · ${FIGURAS[s.figura].dato}`:'Tu dibujo');}
  if(dato&&modo!=='obra'){document.querySelector('#cartel h2').textContent=dato.titulo;document.querySelector('#cartel p').textContent=dato.cuenta;document.querySelector('#cartel span').textContent=dato.detalle;}
  document.querySelector('#nivel span').textContent=modo==='fractal'?`Nivel ${nivel}`:`Paso ${pasos.toFixed(1)}`;requestAnimationFrame(render);}
setInterval(()=>{if(!modo){pizarra();consejo();}},500);
biblioteca();ambiente();actualizar();dimension();requestAnimationFrame(render);
