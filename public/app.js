import {FIGURAS,GRUPOS,COLORES,PALETAS,AMBIENTES,LENTES,PATRONES,INICIO,MISIONES,RETOS,OBRA,LIMITES,PASOS,SALTOS} from './datos.js';
import {pintar,copias} from './motor.js';
import {CONSTRUCCION} from './construccion.js';
import {viaje,aLoseta,zoomFractal,datosDelFractal,mosaicoDe} from './viajes.js';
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
let salidas=[], ondas=[], tocadaEn=0, fractalOn=false, fractalDesde=0, fractalHasta=-9, fractalContados=0, cosmosOn=false, cosmosDesde=0, cosmosHasta=-9, cosmosCam=[0,0], via=null, proyectadoEn=-9;
let retoActivo=false, pista=true, construccionDesde=0, destellos=[], cuantosDestellos=0, cam=null;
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
  sonido=!sonido;if(sonido)await audio.resume();else await audio.suspend();pressed($('sonido'),sonido);aviso(sonido?'Sonido encendido.':'Sonido apagado.',2.5);}catch{aviso('El navegador no permite reproducir sonido.');}}

// ── Dibujitos (iconos) ───────────────────────────────────────────────────
const circ=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
const iconos={pantalla:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',sonido:'M3 9h4l5-5v16l-5-5H3zM16 8q6 4 0 8',estelas:'M3 6h13M6 12h15M3 18h13',ajustes:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',forma:'M12 2l10 18H2z',lapiz:'M4 17l-1 4 4-1L21 6l-4-4z',infinito:'M12 12C3-2-5 23 6 17L18 7c11-6 3 19-6 5',giro:'M5 8a8 8 0 1 1-1 7M2 3v6h6',obra:'M12.20 6.62 15.80 8.78 17.60 10.93 17.60 13.07 15.80 15.22 12.20 17.38 9.50 17.91 7.70 16.84 6.80 14.15 6.80 9.85 7.70 7.16 9.50 6.09z',cosmos:'M21.00 12.00 20.89 13.41 20.56 14.78 20.02 16.09 19.28 17.29 18.36 18.36 17.29 19.28 16.09 20.02 14.78 20.56 13.41 20.89 12.00 21.00 10.59 20.89 9.22 20.56 7.91 20.02 6.71 19.28 5.64 18.36 4.72 17.29 3.98 16.09 3.44 14.78 3.11 13.41 3.00 12.00 3.11 10.59 3.44 9.22 3.98 7.91 4.72 6.71 5.64 5.64 6.71 4.72 7.91 3.98 9.22 3.44 10.59 3.11 12.00 3.00 13.41 3.11 14.78 3.44 16.09 3.98 17.29 4.72 18.36 5.64 19.28 6.71 20.02 7.91 20.56 9.22 20.89 10.59zM5.75 5.52 6.61 6.30 7.57 6.96 8.61 7.48 9.70 7.87 10.84 8.10 12.00 8.17 13.16 8.10 14.30 7.87 15.39 7.48 16.43 6.96 17.39 6.30 18.25 5.52M9.51 20.65 9.76 19.51 9.85 18.36 9.79 17.20 9.57 16.06 9.20 14.95 8.69 13.91 8.04 12.95 7.27 12.08 6.39 11.32 5.42 10.68 4.37 10.19 3.27 9.83M20.73 9.83 19.63 10.19 18.58 10.68 17.61 11.32 16.73 12.08 15.96 12.95 15.31 13.91 14.80 14.95 14.43 16.06 14.21 17.20 14.15 18.36 14.24 19.51 14.49 20.65M11.30 12a0.70 0.70 0 1 0 1.40 0a0.70 0.70 0 1 0 -1.40 0',fractal:'M12.00 4.26 4.38 17.46 19.62 17.46zM12.00 17.46 15.81 10.86 8.19 10.86zM12.00 10.86 13.91 7.56 10.09 7.56zM8.19 17.46 10.09 14.16 6.28 14.16zM15.81 17.46 17.72 14.16 13.91 14.16z',entrar:'M21.50 12.00 20.24 15.33 17.97 17.77 15.16 19.09 12.25 19.26 9.68 18.38 7.75 16.72 6.67 14.60 6.46 12.39 7.07 10.40 8.28 8.88 9.87 8.00 11.56 7.78 13.09 8.19 14.28 9.08 15.00 10.27 15.21 11.55 14.94 12.73 14.29 13.67 13.40 14.25 12.43 14.44 11.52 14.27 10.79 13.80 10.32 13.13 10.15 12.39 10.26 11.69 10.60 11.12 11.09 10.75 11.65 10.60 12.19 10.66 12.63 10.90 12.93 11.27 13.06 11.70 13.03 12.11 12.85 12.45 12.58 12.69 12.26 12.80 11.94 12.79 11.68 12.66 11.49 12.46 11.39 12.22 11.40 11.98 11.48 11.77 11.63 11.62 11.82 11.54 12.00 11.54 12.16 11.60 12.28 11.71M11.30 12a0.70 0.70 0 1 0 1.40 0a0.70 0.70 0 1 0 -1.40 0',volver:'M9 4l-7 8 7 8M3 12h19',deshacer:'M8 4L2 10l6 6M3 10h11a7 7 0 0 1 0 14',limpiar:'M5 6h14M9 6V3h6v3M7 6l1 15h8l1-15',brillo:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',foto:'M3 7h4l2-3h6l2 3h4v14H3zM16 14a4 4 0 1 0-8 0 4 4 0 0 0 8 0',proyector:'M3 5h18v13H3zM8 22l4-4 4 4M8 9l8 4-8 3z',
  repetir:[0,60,120,180,240,300].map(a=>circ(12+8*Math.cos(a*rad),12+8*Math.sin(a*rad),1.8)).join('')+circ(12,12,.6),
  rotar:'M5 8a8 8 0 1 1-1 7M2 3v6h6M12 12l4-4',reflejar:'M12 2v3M12 8v3M12 14v3M12 20v2M9 6L3 12l6 6zM15 6l6 6-6 6z',
  escalar:circ(12,12,2.5)+circ(12,12,5.5)+circ(12,12,9),
  copo:'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 6l-2.5-2.5M12 6l2.5-2.5M12 18l-2.5 2.5M12 18l2.5 2.5',
  estrella_de_mar:'M12 2.5l2.4 7h7.3l-5.9 4.3 2.3 7L12 16.5l-6.1 4.3 2.3-7-5.9-4.3h7.3z',
  girasol:circ(12,12,3.5)+'M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22M4.9 4.9l3.2 3.2M15.9 15.9l3.2 3.2M4.9 19.1l3.2-3.2M15.9 8.1l3.2-3.2',
  caracol:'M12 12a1.5 1.5 0 0 1 3 0a3 3 0 0 1-6 0a4.5 4.5 0 0 1 9 0a6 6 0 0 1-12 0a7.5 7.5 0 0 1 15 0',
  mariposa:'M12 6v13M12 10C9.5 4 3 3.5 3.5 9s5.5 4 8.5 2M12 10c2.5-6 9-6.5 8.5-1s-5.5 4-8.5 2M12 12c-3 1-6.5 3-5 6.5s5-1.5 5-4M12 12c3 1 6.5 3 5 6.5s-5-1.5-5-4',
  reloj:circ(12,12,9)+'M12 7v5l3.5 2'};
const svgPicto=(regla,c)=>`<svg class="picto" viewBox="0 0 24 24" aria-hidden="true">${pictograma(regla,c)}</svg>`;
const svg=(d,cls='')=>`<svg${cls?` class="${cls}"`:''} viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',svg(iconos[el.dataset.icon]||iconos.brillo)));
function dibujoDeFigura(id,conEjes){const f=FIGURAS[id],pts=f.puntos.map(([x,y])=>`${(x*9+12).toFixed(2)},${(12-y*9).toFixed(2)}`).join(' ');
  const ejes=conEjes?f.ejes.map(g=>{const c=Math.cos(g*rad)*11.5,s=Math.sin(g*rad)*11.5;return`<line class="eje" x1="${(12-c).toFixed(2)}" y1="${(12+s).toFixed(2)}" x2="${(12+c).toFixed(2)}" y2="${(12-s).toFixed(2)}"/>`;}).join(''):'';
  return`<svg viewBox="0 0 24 24" aria-hidden="true">${ejes}<polygon points="${pts}"/></svg>`;}

// ── Figuras ──────────────────────────────────────────────────────────────
function biblioteca(){$('figuras').replaceChildren();all('[data-grupo]').forEach(b=>pressed(b,+b.dataset.grupo===grupo));$('figuras').classList.toggle('naturaleza',grupo===1);
  for(const id of GRUPOS[grupo][1]){let b=boton('figuras',FIGURAS[id].nombre,()=>elegirFigura(id));pressed(b,id===figura);b.insertAdjacentHTML('afterbegin',dibujoDeFigura(id,false));}
  $('x-lista').replaceChildren();$('x-lista').classList.toggle('naturaleza',grupo===1);
  for(const id of GRUPOS[grupo][1]){let b=boton('x-lista','',()=>elegirFigura(id));b.title=FIGURAS[id].nombre;b.setAttribute('aria-label',FIGURAS[id].nombre);pressed(b,id===figura);b.innerHTML=dibujoDeFigura(id,false);}}
function elegirFigura(id){
  // Con una figura seleccionada, el botón la CAMBIA a esa figura; si no, la figura queda lista para ponerla.
  if(seleccion>=0&&S.semillas[seleccion]){const s=S.semillas[seleccion];tocada();if(s.figura!==id||s.puntos){cambio(()=>{const {puntos,...resto}=S.semillas[seleccion];S.semillas[seleccion]={...resto,figura:id};});vistaFigura={figura:id,t:ahora()};aviso(PARA_NINOS[id],6);onda(s.x,s.y);sonar('colocar',{r:Math.hypot(s.x,s.y),figura:id});}}
  else aviso(`${FIGURAS[id].nombre}: toca dentro del círculo para ponerla.`,4);
  figura=id;construccionDesde=ahora();ocultarPista();biblioteca();actualizar();}
all('[data-grupo]').forEach(b=>b.onclick=()=>{const nuevo=+b.dataset.grupo;if(nuevo!==grupo){grupo=nuevo;sonar('paso');}biblioteca();});

// ── Ambiente y colores ───────────────────────────────────────────────────
for(const a of AMBIENTES){let b=boton('ambientes','',()=>{S.ambiente=a.clave;ambiente();sonar('paso');});b.title=a.nombre;b.setAttribute('aria-label',a.nombre);b.dataset.ambiente=a.clave;b.style.setProperty('--tono',a.acento);}
function ambiente(){let a=AMBIENTES.find(a=>a.clave===S.ambiente);for(const [k,v]of Object.entries({fondo:a.fondo,nube:a.nube[0],otra:a.nube[1],amb:a.acento}))document.documentElement.style.setProperty('--'+k,v);all('[data-ambiente]').forEach(b=>pressed(b,b.dataset.ambiente===S.ambiente));}
for(const [cajaColores,cajaPaletas,conNombre] of [['colores','paletas',true],['x-colores','x-paletas',false]])for(const [id,c]of Object.entries({...COLORES,...PALETAS})){let pal=id in PALETAS,b=boton(pal?cajaPaletas:cajaColores,pal&&conNombre?c.nombre:'',()=>{const s=seleccion>=0?S.semillas[seleccion]:null;if(s){tocada();if(s.color!==id){onda(s.x,s.y);sonar('colocar',{r:Math.hypot(s.x,s.y),figura:s.figura});}}cambio(()=>{color=id;if(s)S.semillas[seleccion].color=id;});});b.dataset.color=id;b.title=c.nombre;b.setAttribute('aria-label',c.nombre);b.style.setProperty('--tono',c.arcoiris||id==='infinito'?'conic-gradient(#ff2d9b,#ffc65a,#7dff7a,#19e8e0,#4f8cff,#b57bff,#ff2d9b)':`linear-gradient(120deg,${c.tonos.length>1?c.tonos.join(','):c.tonos[0]+','+c.tonos[0]})`);if(pal)b.insertAdjacentHTML('afterbegin',`<i style="background:linear-gradient(90deg,${c.tonos.join(',')})"></i>`);}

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
function cargar(p){S.codigo=clone(p.codigo);S.semillas=p.semillas.map(polar);seleccion=-1;ocultarPista();}

// ── Misión ───────────────────────────────────────────────────────────────
const listaDeMisiones=()=>avanzado?RETOS:MISIONES, claveDeMision=i=>(avanzado?'r':'m')+i;
$('otra').onclick=()=>{const lista=listaDeMisiones();let sig=(mision+1)%lista.length;
  for(let s=1;s<=lista.length;s++){const k=(mision+s)%lista.length;if(!completadas.has(claveDeMision(k))){sig=k;break;}}mision=sig;sonar('paso');actualizar();};
$('pista').onclick=()=>aviso(listaDeMisiones()[mision].pista,9);
function alternarModo(){avanzado=!avanzado;document.body.classList.toggle('avanzado',avanzado);$('mas').setAttribute('aria-expanded',avanzado);mision=0;tema='rotar';escala();actualizar();requestAnimationFrame(()=>{dimension();miniaturas();});}
$('mas').onclick=alternarModo;$('sencillo').onclick=alternarModo;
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
  sonar('logro');ocultarPista();biblioteca();}
$('quitar').onclick=()=>{if(seleccion>=0)despedir(seleccion,true);};
estirador();
$('foto').onclick=guardarImagen;
$('completa').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else aviso('Usa el menú de tu navegador para ampliar la pantalla.');}catch{aviso('No se pudo abrir la pantalla completa.');}};
$('sonido').onclick=alternarSonido;
$('cosmo').onclick=()=>{otroConsejo++;sonar('paso');consejo();};

// ── La pizarra: «lo que acaba de pasar» ─────────────────────────────────
let ultimaPizarra='';
function pizarra(){const c=S.codigo,t=ahora();let fig=null;
  if(vistaFigura&&t-vistaFigura.t<9&&vistaFigura.t>=temaEn&&FIGURAS[vistaFigura.figura])fig=vistaFigura.figura;
  const l=LENTES.find(q=>q.clave===lente);let dibujo,rotulo='',cuenta='',clase='',detalle='',pie;
  const inf=textosDelInfinito();
  if(inf){dibujo=`<svg viewBox="0 0 24 24" aria-hidden="true" style="color:#b894ff"><path d="${iconos[inf.icono]}"/></svg>`;rotulo=inf.rotulo;clase='frase';cuenta=inf.cuenta;detalle=inf.detalle;pie=inf.pie;}
  else if(fig){dibujo=dibujoDeFigura(fig,true);clase='nombre';cuenta=FIGURAS[fig].nombre;const d=PARA_NINOS[fig].split(': ')[1];detalle=d[0].toUpperCase()+d.slice(1);pie=`Líneas punteadas: ${ejesDeSimetria(fig)}.`;}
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
    lista.push(fractalOn?'Con el fractal encendido, toca «Entrar»: un viaje que no se acaba.':'Toca «Fractal»: tus reglas se repiten sin fin.');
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
  if(p.cumplida&&!completadas.has(clave)&&(!avanzado||retoActivo)){completadas.add(clave);aviso(`¡${avanzado?'Reto logrado':'Misión lograda'}: ${m.titulo}! ${m.dato}`,10);sonar('logro');}
  const lograda=completadas.has(clave),porc=lograda?100:p.porcentaje;
  texto('reto',`${lograda?'Lograda':avanzado?'Reto':'Misión'} ${mision+1} de ${lista.length} · ${m.titulo}`);texto('objetivo',m.mision);
  $('avance').value=porc;texto('porc',`${porc} %`);$('mision').classList.toggle('lograda',lograda);
  $('puntos').innerHTML=lista.map((_,i)=>`<i class="${i===mision?'ahora ':''}${completadas.has(claveDeMision(i))?'hecho':''}"></i>`).join('');
  $('vivo').hidden=porc>0&&!lograda;
  $('deshacer').disabled=!historial.length;$('limpiar').disabled=!S.semillas.length;
  pizarra();consejo();explorador();}

// ── Viajes: Mi obra, Cosmos, Fractal, Entrar y Proyectar ─────────────────
function entrar(m,callado=false){
  if(m!=='proyectar'&&!S.semillas.length){aviso(m==='obra'?'Primero pon una figura: tu obra se hace con tus figuras.':'Primero pon una figura: el viaje se hace con tus figuras.',4);return;}
  if(m==='proyectar'){if(!callado){const t=ahora();if(t-proyectadoEn<1.5)return;proyectadoEn=t;}document.querySelector('#leyenda b').textContent=fraseDelCodigo(S.codigo);document.querySelector('#leyenda span').textContent=explicarRotar(S.codigo);}
  vueltaFoco=document.activeElement;gesto=null;seleccion=-1;
  if(m==='entrar'){cosmosOn=false;cosmosHasta=-9;via=prepararViaje();ocultarPista();}else via=null;   // un infinito a la vez: el viaje parte del patrón de siempre
  modo=m;rotacionAntesObra=S.rotacion;inicio=performance.now()/1000;nivel=3;pasos=0;camara=[0,0];
  if(m!=='proyectar'){viajes++;sonar('viaje',true);}
  else if(!callado){for(let i=0;i<4;i++)onda(0,0,i*.14);sonar('logro');aviso('Tu obra, en grande. Toca «Mostrar controles» para seguir creando.',6);}
  document.body.classList.add('inmersion');$('viaje').hidden=m==='proyectar';$('proyeccion').hidden=m!=='proyectar';$('cartel').hidden=m==='proyectar';$('tiempo').hidden=m!=='obra';$('nivel').hidden=true;$('centrar').hidden=true;
  texto('indicacion',m==='obra'?'Mi obra · 35 segundos':'');(m==='proyectar'?$('cerrarMuro'):$('salir')).focus();puertas();dimension();}
// «Salir» (o el final del viaje): en «Entrar» la vista vuelve despacio a la de antes y después regresa la interfaz.
function salir(){
  if(modo==='entrar'&&via){if(!via.saliendo){via.saliendo=true;via.salioEn=via.edad;via.pasosAlSalir=via.pasos;$('viaje').hidden=true;sonar('viaje',false);}return;}
  if(modo==='obra'){sonar('viaje',false);S.rotacion=rotacionAntesObra;}
  modo='';via=null;gesto=null;document.body.classList.remove('inmersion');for(const id of ['viaje','cartel','proyeccion'])$(id).hidden=true;dimension();actualizar();vueltaFoco?.focus();}
function cerrarViaje(){via=null;salir();}
all('[data-viaje]').forEach(b=>b.onclick=()=>{const v=b.dataset.viaje;if(v==='fractal')alternarFractal();else if(v==='cosmos')alternarCosmos();else entrar(v);});
$('salir').onclick=salir;$('proyectar').onclick=()=>entrar('proyectar');$('cerrarMuro').onclick=salir;

// «Fractal» y «Cosmos» se encienden y se apagan aquí mismo, sin salir del patrón (nucleo.py · alternar_fractal, alternar_cosmos).
function puertas(){pressed(document.querySelector('[data-viaje=fractal]'),fractalOn);pressed(document.querySelector('[data-viaje=cosmos]'),cosmosOn);}
function alternarFractal(){if(modo)return;fractalOn=!fractalOn;
  if(fractalOn){cosmosOn=false;cosmosHasta=-9;fractalDesde=ahora();fractalContados=0;ocultarPista();
    if(S.semillas.length)aviso('Fractal: cada copia de tu patrón se vuelve el patrón entero, más chico, sin fin.',6);else aviso('Pon una figura: el fractal se hace con tus figuras.',4);}
  else fractalHasta=ahora();
  sonar('regla',fractalOn);puertas();actualizar();}
function alternarCosmos(){if(modo)return;if(!cosmosOn&&fractalOn)alternarFractal();
  gesto=null;seleccion=-1;cosmosOn=!cosmosOn;ocultarPista();
  if(cosmosOn){cosmosDesde=ahora();cosmosCam=[0,0];aviso('Cosmos: tu patrón llena un mundo sin fin. Arrastra para viajar. Toca cualquier loseta: tu figura aparece en todas.',8);}
  else cosmosHasta=ahora();
  sonar('regla',cosmosOn);puertas();actualizar();}
function opCosmos(){const t=ahora();return{modo:'cosmos',radio:R*dpr,tiempo:t-cosmosDesde,camara:cosmosCam,salida:cosmosOn?undefined:(t-cosmosHasta)/1.6};}
const miles=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
// Lo que dicen las pizarras con el Cosmos o el Fractal encendidos (cosmos.py · letrero; geometria.py · textos_del_fractal).
function textosDelInfinito(){const c=efectivo(S.codigo);
  if(cosmosOn){const {p,q}=mosaicoDe(c.n),plano=180*(p-2)/p,suma=q*plano,curvo=360/q;
    return{icono:'cosmos',rotulo:`Cosmos · mundo curvo {${p}, ${q}}`,cuenta:`Losetas de ${p} lados: en cada esquina se juntan ${q}`,
      detalle:`${q} × ${grados(plano)} ${igual(plano,suma)} ${grados(suma)}: en un piso plano no caben (una vuelta son 360°). En este mundo curvo, sí.`,
      pie:'Arrastra para viajar. Toca cualquier loseta: tu figura aparece en todas.',otra:`Aquí cada esquina mide ${grados(curvo)}: ${q} × ${grados(curvo)} = 360°.`};}
  if(fractalOn){if(!S.semillas.length)return{icono:'fractal',rotulo:'Fractal · tus reglas, sin fin',cuenta:'Pon una figura: el fractal se hace con tus figuras.',detalle:'',pie:cuentaDeFiguras(S.codigo,0),otra:''};
    const f=datosDelFractal(S),copias=t=>`${miles(t)} ${t===1?'copia':'copias'}`;
    const niveles=[1,2,3,4].map(k=>k===1?`Nivel 1: ${copias(f.n)}`:`Nivel ${k}: ${f.n}${superindice(k)} = ${copias(f.n**k)}`);
    let razon=`Cada nivel, ×${fijo(f.razon)} más chico`;if(Math.abs(f.escala-1)>1e-9&&f.copias>1)razon+=`; y en la espiral, cada copia ×${fijo(f.escala)} de la anterior`;
    const frase=f.n===1?'Tu patrón se copia dentro de sí mismo, cada vez más chico, sin fin.':f.espejo?`Cada copia de tu patrón se vuelve el patrón entero, más chico: ${f.copias} ${f.copias===1?'copia':'copias'} × 2 del espejo = ${f.n} en cada nivel.`:`Cada copia de tu patrón se vuelve el patrón entero, más chico: ${f.n} en cada nivel, sin fin.`;
    return{icono:'fractal',rotulo:'Fractal · tus reglas, sin fin',cuenta:niveles.join(' · '),detalle:razon,pie:frase,otra:razon};}
  return null;}

// «Entrar»: un viaje al centro que avanza solo, paso a paso; cada toque da un paso más y al final regresa solo (nucleo.py).
const VIAJE={segundos:13,entrada:1,salida:1.1,regreso:.26,escala:.8,aumento:1.45,aumentoFractal:1.9,giro:75,pasoMinimo:.8,pausa:.3,toques:10,toquesDesde:.45,primera:.25,pausaToque:.12,rampa:.18};
const suaveV=x=>(x=clamp(x,0,1),x*x*(3-2*x)), vueltaCorta=g=>((g+180)%360+360)%360-180;
function zoomDelViaje(){const c=efectivo(S.codigo),n=c.n,giro=n>1?c.angulo:0,propia=n>1&&!sinEscala(c),escala=propia?c.escala:VIAJE.escala;return{escala,giro,aumento:1/escala,propia};}
function duracionDelPaso(z){return Math.max(VIAJE.pasoMinimo,1.5*Math.abs(Math.log(z.escala))/Math.log(VIAJE.aumento),1.5*Math.abs(z.giro)/VIAJE.giro);}
function duracionDelRegreso(z,p,minimo){return Math.max(minimo,1.5*Math.abs(vueltaCorta(z.giro*p))/VIAJE.giro,1.5*p*Math.abs(Math.log(z.escala))/(2*Math.log(VIAJE.aumento)));}
function prepararViaje(){const V=VIAJE,vuelo=V.segundos-V.entrada-V.salida,ida=vuelo*(1-V.regreso);
  const base={edad:0,pasos:0,cima:0,toques:0,toquesDestino:0,toquesMax:V.toques,regresando:false,saliendo:false,toco:false};
  if(fractalOn&&S.semillas.length){const z=zoomFractal(S),paso=Math.log(Math.max(1.0001,z.aumento));let porSegundo=Math.log(V.aumentoFractal)/paso;
    if(z.giro)porSegundo=Math.min(porSegundo,V.giro/Math.abs(z.giro));
    return{...base,fractal:z,zoom:{escala:1/z.aumento,giro:z.giro,aumento:z.aumento},pasosIda:porSegundo*ida*(1-V.rampa)};}
  const z=zoomDelViaje(),dura=duracionDelPaso(z);let regreso=vuelo-ida,pasosIda=Math.max(1,Math.floor((ida-V.primera+V.pausa)/(dura+V.pausa)));
  for(let i=0;i<3;i++){regreso=duracionDelRegreso(z,pasosIda,vuelo-ida);pasosIda=Math.max(1,Math.floor((vuelo-regreso-V.primera+V.pausa)/(dura+V.pausa)));}
  return{...base,zoom:z,dura,regreso:duracionDelRegreso(z,pasosIda,vuelo-ida),pasosIda,hechos:0,autoHechos:0,toquesDados:0,avance:-1,espera:V.primera,regresoT:0};}
function darPaso(){const v=via;if(!v||v.regresando||v.toquesDestino>=v.toquesMax)return;v.toquesDestino+=v.fractal?1/3:1;v.toco=true;sonar('paso');}
function vueloV(t,segundos,regreso){const vuelta=segundos*clamp(regreso,.05,.9),ida=segundos-vuelta,r=VIAJE.rampa;
  if(t<=0)return[0,false];if(t>=segundos)return[0,true];if(t>=ida){const x=(t-ida)/vuelta;return[1-x*x*(3-2*x),true];}
  const x=t/ida,tope=1/(1-r);if(x<r)return[tope*x*x/(2*r),false];if(x>1-r)return[1-tope*(1-x)**2/(2*r),false];return[tope*(x-r/2),false];}
function avanzarViaje(dt){const v=via,V=VIAJE,vuelo=V.segundos-V.entrada-V.salida;v.edad+=dt;
  if(v.saliendo){if(v.edad-v.salioEn>=V.salida)cerrarViaje();return;}
  if(v.fractal){const tope=dt*Math.log(2.5)/Math.log(Math.max(1.0001,v.fractal.aumento)),hacia=v.toques+(v.toquesDestino-v.toques)*(1-Math.exp(-dt/.16));
    v.toques=Math.min(v.toquesDestino,v.toques+Math.min(tope,Math.max(0,hacia-v.toques)));
    const [av,regresa]=vueloV(v.edad-V.entrada,vuelo,V.regreso);v.regresando=regresa;v.pasos=regresa?v.cima*av:v.pasosIda*av+v.toques;if(!regresa)v.cima=v.pasos;
    if(v.edad>=V.entrada+vuelo)salir();return;}
  const ida=vuelo-v.regreso;
  if(v.edad<V.entrada){v.pasos=0;v.espera=V.primera;return;}
  if(v.regresando){v.regresoT+=dt;v.pasos=v.cima*(1-suaveV(v.regresoT/v.regreso));if(v.regresoT>=v.regreso){v.pasos=0;salir();}return;}
  if(v.avance>=0){v.avance+=dt/Math.max(.05,v.dura);if(v.avance>=1){v.avance=-1;v.hechos++;v.espera=v.toquesDados<Math.floor(v.toquesDestino)?V.pausaToque:V.pausa;}}
  else{v.espera-=dt;if(v.espera<=0){
    if(v.toquesDados<Math.floor(v.toquesDestino)){v.toquesDados++;v.avance=0;}
    else if(v.autoHechos<Math.floor(v.pasosIda)){v.autoHechos++;v.avance=0;}
    else if(v.edad-V.entrada>=ida){v.regresando=true;v.cima=v.hechos;v.regresoT=0;v.regreso=duracionDelRegreso(v.zoom,v.hechos,v.regreso);}}}
  v.pasos=v.hechos+(v.avance>=0?suaveV(v.avance):0);if(!v.regresando)v.cima=v.pasos;}
// El letrero del viaje (interfaz.py · _viaje): la regla de cada paso y cuánto ha crecido todo.
function letreroDelViaje(v,dato){const z=v.zoom,c=efectivo(S.codigo);let titulo,detalle;
  if(v.fractal){titulo=dato.titulo;detalle=dato.cuenta;}
  else{titulo=c.n<2?'Tu figura, una dentro de otra':z.escala>1?'Viaje hacia afuera de tu patrón':'Viaje al centro de tu patrón';
    const a=z.aumento,g=Math.abs(z.giro),cambioV=`${a>=1?'crece':'se achica'} ${igual(a)==='='?'':'≈ '}×${num(a)}`;
    detalle=g?`Cada paso: gira ${igual(g)==='='?'':'≈ '}${grados(g)} y ${cambioV}`:`Cada paso: ${cambioV}`;}
  const dados=Math.max(0,Math.floor(v.pasos+.03)),escrito=+num(z.aumento).replace('−','-'),total=escrito**dados;
  const numeros=dados===1?`${igual(z.aumento)==='='?'':'≈ '}×${num(z.aumento)}`:dados>1?`${num(escrito)}${superindice(dados)} ${igual(escrito,total)} ×${num(total)}`:'×1';
  const arriba=v.regresando&&dados>0?'De vuelta al principio':!v.toco&&v.toquesMax>0&&!v.regresando?'Toca para avanzar':`${dados} ${dados===1?'paso':'pasos'} · ${z.aumento>=1?'creció':'se achicó'}`;
  texto('indicacion','');document.querySelector('#cartel h2').textContent=titulo;document.querySelector('#cartel p').textContent=detalle;const sp=document.querySelector('#cartel span'),k=arriba+'|'+numeros;if(sp.dataset.k!==k||!sp.querySelector('b')){sp.dataset.k=k;const bb=document.createElement('b');bb.textContent=numeros;sp.replaceChildren(arriba,bb);}}

// Atajos del teclado (los mismos que en Python).
document.addEventListener('keydown',e=>{if(e.target.closest?.('input'))return;
  const k=e.key.toLowerCase();
  if(modo){if(modo!=='proyectar'||e.key==='Escape'||k==='h'){e.preventDefault();salir();}return;}
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();$('deshacer').click();return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(k==='z')$('deshacer').click();else if(/^[1-9]$/.test(k))elegirFigura(Object.keys(FIGURAS)[+k-1]);
  else if(k==='g')$('x-guias').click();else if(k==='e')$('estelas').click();else if(k==='h')entrar('proyectar',true);
  else if(k==='s')$('foto').click();else if(k==='f')$('completa').click();else if(k==='c')$('x-camara').click();
  else if(k==='m')alternarModo();else if(k==='n')$('sonido').click();
  else if(k==='r'){if(!avanzado)alternarModo();$('x-retos').click();}});

// ── El disco ─────────────────────────────────────────────────────────────
function dimension(){const b=canvas.getBoundingClientRect();W=b.width;H=b.height;dpr=Math.min(devicePixelRatio||1,2);for(const c of [canvas,guia]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);}R=Math.max(1,Math.min(W,H)*(modo?.46:avanzado?.39:.415));CX=W/2;CY=H/2;}
new ResizeObserver(dimension).observe($('area'));
function punto(e){let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left-CX)/R,y=-(e.clientY-b.top-CY)/R;if(!modo){let a=-S.rotacion*rad;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];}return[x,y];}
function tocada(){tocadaEn=ahora();}
function onda(x,y,retraso=0){ondas=ondas.slice(-11).concat([{x,y,t:ahora()+retraso}]);}
// Un toque sobre una figura puesta: queda seleccionada, «saluda» (dice qué es), deja su aro de luz y suena.
function seleccionar(i){const s=S.semillas[i];if(!s)return;seleccion=i;tocada();onda(s.x,s.y);sonar('colocar',{r:Math.hypot(s.x,s.y),figura:s.figura});
  if(FIGURAS[s.figura]&&!s.puntos){vistaFigura={figura:s.figura,t:ahora()};aviso(PARA_NINOS[s.figura],6);}actualizar();}
// La figura se va con una salida breve: se encoge girando, con todas sus copias, y deja un aro de luz.
function despedir(i,guardar){const s=S.semillas[i];if(!s)return;if(guardar)recordar();S.semillas.splice(i,1);seleccion=-1;S.version++;
  salidas=salidas.slice(-3).concat([{s:{...s},t:ahora()}]);onda(s.x,s.y);sonar('regla',false);aviso('Se fue. «Deshacer» la trae de vuelta.',3.5);actualizar();}
function enPantalla(e){const b=canvas.getBoundingClientRect();return[(e.clientX-b.left-CX)/R,-(e.clientY-b.top-CY)/R];}
// En el Cosmos, un toque en cualquier loseta pone la figura: sale en todas.
function ponerEnCosmos(x,y){if(S.semillas.length>=MAX_SEMILLAS)return aviso('El espacio está lleno de figuras. Deshaz o borra para seguir.');
  const z=aLoseta(x,y,S,opCosmos());if(!z)return;const a=-S.rotacion*rad,px=z[0]*Math.cos(a)-z[1]*Math.sin(a),py=z[0]*Math.sin(a)+z[1]*Math.cos(a);
  if(Math.hypot(px,py)>1)return;recordar();S.semillas.push({figura,x:px,y:py,tamano,giro:giroRadial(px,py),color});S.version++;sonar('colocar',{r:Math.hypot(px,py),figura});actualizar();}
canvas.onpointerdown=e=>{
  if(modo==='obra'){salir();return;}                                   // en la obra, cualquier toque solo la detiene
  if(modo==='entrar'){if(via&&!via.saliendo&&via.edad>=VIAJE.toquesDesde)darPaso();return;}   // en el viaje, cada toque es un paso
  if(gesto||modo)return;let p=punto(e);
  if(Math.hypot(...p)>1){destello(e);return;}
  ocultarPista();canvas.setPointerCapture(e.pointerId);
  if(cosmosOn){gesto={id:e.pointerId,cosmos:true,px:e.clientX,py:e.clientY,last:enPantalla(e),moved:false};return;}
  let hit=-1;for(let i=S.semillas.length-1;i>=0;i--)if(Math.hypot(p[0]-S.semillas[i].x,p[1]-S.semillas[i].y)<Math.max(.06,S.semillas[i].tamano*.42)){hit=i;break;}
  const s=S.semillas[hit];let propio=s?(((s.giro-giroRadial(s.x,s.y))%360)+360)%360:0;if(propio<1e-6||360-propio<1e-6)propio=0;
  gesto={id:e.pointerId,start:p,last:p,points:[p],hit,moved:false,px:e.clientX,py:e.clientY,fuera:false,desfase:[0,0],propio};ayudaIman='';
  if(hit<0)onda(p[0],p[1]);else tocada();};
canvas.onpointermove=e=>{if(!gesto||gesto.id!==e.pointerId)return;
  if(!gesto.moved){if(Math.hypot(e.clientX-gesto.px,e.clientY-gesto.py)<8)return;   // un toque que tiembla sigue siendo un toque
    gesto.moved=true;
    if(!gesto.cosmos&&gesto.hit>=0){const s=S.semillas[gesto.hit],p0=punto(e);recordar();gesto.desfase=[s.x-p0[0],s.y-p0[1]];if(seleccion!==gesto.hit)seleccion=-1;}
    else if(!gesto.cosmos)seleccion=-1;}                                // ya es un dibujo: la figura seleccionada se suelta
  if(gesto.cosmos){const q=enPantalla(e);let x=cosmosCam[0]-(q[0]-gesto.last[0]),y=cosmosCam[1]-(q[1]-gesto.last[1]);const r=Math.hypot(x,y);if(r>.9){x*=.9/r;y*=.9/r;}cosmosCam=[x,y];gesto.last=q;return;}
  let p=punto(e);
  if(gesto.hit>=0){const s=S.semillas[gesto.hit];if(!s){gesto=null;return;}tocada();
    const fuera=Math.hypot(...p)>1.08;let lx=p[0]+gesto.desfase[0],ly=p[1]+gesto.desfase[1];const r=Math.hypot(lx,ly);if(r>1){lx/=r;ly/=r;}
    let nx=lx,ny=ly,ayuda='';if(!fuera){const snap=iman(S,gesto.hit,lx,ly);nx=snap.x;ny=snap.y;ayuda=snap.ayuda||'';const rr=Math.hypot(nx,ny);if(rr>1){nx/=rr;ny/=rr;}}
    const gr=giroRadial(nx,ny);Object.assign(s,{x:nx,y:ny,giro:gesto.propio?(gr+gesto.propio)%360:gr});S.version++;
    if(fuera&&!gesto.fuera)aviso('Si la sueltas aquí, se va.',3);gesto.fuera=fuera;
    if(ayuda&&ayuda!==ayudaIman){aviso(ayuda,2.6);sonar('paso');}ayudaIman=ayuda;}
  else if(gesto.points.length<1000)gesto.points.push(p);
  gesto.last=p;};
function terminar(e){if(!gesto||gesto.id!==e.pointerId)return;let g=gesto;gesto=null;
  if(g.cosmos){if(!g.moved)ponerEnCosmos(...enPantalla(e));return;}
  if(modo)return;
  if(g.hit>=0){const s=S.semillas[g.hit];if(!s)return;tocada();
    if(!g.moved){seleccionar(g.hit);return;}
    if(g.fuera){despedir(g.hit,false);return;}                          // la soltó fuera del círculo: se va
    movidas++;onda(s.x,s.y);sonar('colocar',{r:Math.hypot(s.x,s.y),figura:s.figura});S.version++;actualizar();return;}
  if(!g.moved&&seleccion>=0){seleccion=-1;actualizar();return;}          // con una figura seleccionada, un toque en vacío solo la suelta
  if(S.semillas.length>=MAX_SEMILLAS)return aviso('El espacio está lleno de figuras. Deshaz o borra para seguir.');
  let semilla=g.moved?reconocer(g.points):{figura,x:g.start[0],y:g.start[1],tamano,giro:giroRadial(g.start[0],g.start[1])};
  if(semilla){recordar();S.semillas.push({...semilla,color});S.version++;
    if(!semilla.puntos&&FIGURAS[semilla.figura]){vistaFigura={figura:semilla.figura,t:ahora()};if(g.moved){dibujos++;aviso(dibujoPerfecto(semilla.figura),4);}}
    sonar('colocar',{r:Math.hypot(semilla.x,semilla.y),figura:semilla.figura});actualizar();}}
canvas.onpointerup=terminar;canvas.onpointercancel=()=>{gesto=null;};

// Las guías del disco, como en motor.py: el aro fino, el dial (marcas cada 5°, 15° y 45°) y, al tocar una regla, su dibujo.
function polarXY(g,r){return[Math.cos(g*rad)*r,Math.sin(g*rad)*r];}
function trazos(lineas,color,ancho){gtx.strokeStyle=color;gtx.lineWidth=ancho/R;gtx.beginPath();for(const [a,b] of lineas){gtx.moveTo(...a);gtx.lineTo(...b);}gtx.stroke();}
function aro(r,color,ancho=1){gtx.strokeStyle=color;gtx.lineWidth=ancho/R;gtx.beginPath();gtx.arc(0,0,r,0,Math.PI*2);gtx.stroke();}
function dibujarGuias(){gtx.setTransform(dpr,0,0,dpr,0,0);gtx.clearRect(0,0,W,H);if(modo){if(ondas.length){gtx.save();gtx.translate(CX,CY);gtx.scale(R,-R);dibujarOndas();gtx.restore();}return;}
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
  dibujarOndas();dibujarDestellos();if(cam&&cam.cursor){gtx.fillStyle='rgba(255,255,255,.85)';gtx.beginPath();gtx.arc(...cam.cursor,4/R,0,Math.PI*2);gtx.fill();}
  if(gesto&&gesto.hit<0&&gesto.moved){gtx.rotate((S.rotacion||0)*rad);gtx.strokeStyle='#ffffff';gtx.lineWidth=1.5/R;gtx.beginPath();gesto.points.forEach(([x,y],i)=>i?gtx.lineTo(x,y):gtx.moveTo(x,y));gtx.stroke();}
  gtx.restore();}

// Las ondas: un anillo de luz fino que se abre donde se acaba de tocar y se apaga solo (motor.py, 1.2 s).
function dibujarOndas(){const t=ahora();ondas=ondas.filter(o=>t-o.t<1.2);if(!ondas.length)return;gtx.save();gtx.rotate((S.rotacion||0)*rad);gtx.lineWidth=1.2/R;
  for(const o of ondas){const a=(t-o.t)/1.2;if(a<0)continue;gtx.strokeStyle=`rgba(169,245,255,${.42*(1-a)**2})`;gtx.beginPath();gtx.arc(o.x,o.y,.04+.26*a,0,Math.PI*2);gtx.stroke();}gtx.restore();}
function render(ms){let t=ms/1000,dt=Math.min(.05,t-ultimo||0);ultimo=t;const velocidad=GIROS[giro][1];if(S.vivo){reloj+=dt;S.rotacion=(S.rotacion+velocidad*dt)%360;}
  ctx.setTransform(dpr,0,0,dpr,0,0);const conservar=S.estelas&&!modo&&!cosmosOn&&!fractalOn&&S.version===ultimaVersion&&velocidad!==0;
  // El disco no tiene fondo propio (como en Python): con «Estelas», lo de antes se apaga despacio.
  if(conservar){ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(0,0,W,H);ctx.restore();}else ctx.clearRect(0,0,W,H);
  ultimaVersion=S.version;ctx.save();ctx.translate(CX,CY);ctx.scale(R,-R);ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.clip();
  let edad=t-inicio,op={modo,radio:R*dpr,tiempo:edad,nivel,pasos,camara,auto:modo==='obra'},dato;
  if(modo==='obra'){let tramos=[['figura',OBRA.tu_figura],['entrar',OBRA.hacia_adentro],['fractal',OBRA.sin_fin],['cosmos',OBRA.mundo_curvo],['cierre',OBRA.cierre]],local=edad,actual='cierre';for(const [m,d]of tramos){actual=m;if(local<d)break;local-=d;}op.modo=actual;op.tiempo=local;op.pasos=OBRA.pasos*clamp(local/OBRA.hacia_adentro,0,1);op.nivel=OBRA.niveles;if(['entrar','fractal','cosmos'].includes(actual))dato=viaje(ctx,S,reloj,op);else{pintar(ctx,S,reloj,{radio:R*dpr,trazo:actual==='figura'?clamp(local/3,0,1):1});dato={titulo:actual==='figura'?'Tu figura':'Tu obra',cuenta:actual==='figura'?'Todo empieza con tu dibujo':'El infinito nace de una regla',detalle:'Laboratorio de códigos geométricos'};}document.querySelector('#cartel h2').textContent=dato.titulo;document.querySelector('#cartel p').textContent=dato.cuenta;document.querySelector('#cartel span').textContent=dato.detalle;$('tiempo').style.transform=`scaleX(${clamp(edad/35,0,1)})`;if(edad>=35)salir();}
  else if(modo==='entrar'&&via){avanzarViaje(dt);
    if(via){const v=via,u=v.saliendo?clamp((v.edad-v.salioEn)/VIAJE.salida,0,1):0,pa=v.saliendo?(v.fractal?v.pasosAlSalir%1:v.pasosAlSalir)*(1-suaveV(u)):v.pasos;
      dato=viaje(ctx,S,reloj,{modo:'entrar',radio:R*dpr,tiempo:v.edad,pasos:pa,salida:u,cima:v.saliendo?(v.fractal?0:v.pasosAlSalir):v.regresando?v.cima:0,fractal:!!v.fractal});letreroDelViaje(v,dato);}
    else pintar(ctx,S,reloj,{radio:R*dpr});}
  else if(!modo&&(cosmosOn||ahora()-cosmosHasta<1.6))viaje(ctx,S,reloj,opCosmos());
  else if(!modo&&(fractalOn||ahora()-fractalHasta<.45)){const tf=ahora();viaje(ctx,S,reloj,{modo:'fractal',radio:R*dpr,tiempo:tf-fractalDesde,nivel:4,salida:fractalOn?undefined:(tf-fractalHasta)/.45});
    if(fractalOn&&S.semillas.length){const nv=Math.min(4,Math.floor((tf-fractalDesde)/.5));if(nv>fractalContados){fractalContados=nv;sonar('paso');}}}   // cada nivel nuevo suena
  else pintar(ctx,S,reloj,{radio:R*dpr});
  if(!modo&&salidas.length){const ts=ahora();salidas=salidas.filter(q=>ts-q.t<.42);
    if(salidas.length&&!cosmosOn)pintar(ctx,{...S,estelas:false,semillas:salidas.map(q=>{const u=(ts-q.t)/.42;return{...q.s,tamano:Math.max(.004,q.s.tamano*(1-u)**2),giro:q.s.giro+70*u*u};})},reloj,{radio:R*dpr});}
  if(seleccion>=0&&!gesto&&ahora()-tocadaEn>6)seleccion=-1;              // sin tocarla un rato, la figura seleccionada se suelta sola
  ctx.restore();dibujarGuias();if(avanzado&&!modo)construccion();document.body.classList.toggle('con-pista',pista&&ahora()>2.2);
  $('edicion').hidden=modo!==''||cosmosOn||seleccion<0||!S.semillas[seleccion];const s=S.semillas[seleccion];
  if(s&&!modo){let a=S.rotacion*rad,x=s.x*Math.cos(a)-s.y*Math.sin(a),y=s.x*Math.sin(a)+s.y*Math.cos(a),r=Math.max(24,s.tamano*R);Object.assign($('edicion').style,{left:(CX+x*R-r)+'px',top:(CY-y*R-r)+'px',width:2*r+'px',height:2*r+'px'});
    texto('etiqueta',FIGURAS[s.figura]&&!s.puntos?`${FIGURAS[s.figura].nombre} · ${FIGURAS[s.figura].dato}`:'Tu dibujo');}
  if(dato&&modo!=='obra'&&modo!=='entrar'){document.querySelector('#cartel h2').textContent=dato.titulo;document.querySelector('#cartel p').textContent=dato.cuenta;document.querySelector('#cartel span').textContent=dato.detalle;}
  document.querySelector('#nivel span').textContent=modo==='fractal'?`Nivel ${nivel}`:`Paso ${pasos.toFixed(1)}`;requestAnimationFrame(render);}
setInterval(()=>{if(!modo){pizarra();consejo();}},500);

// ══ «Más controles»: la pantalla del explorador (interfaz.py · _dibujar_explorador) ═══════════════════════
const XREGLAS=['repetir','rotar','reflejar','escalar','simetria'];
const NOMBRES_X={...NOMBRES,simetria:'Simetría'};
const LUZ='#f2f5fc', SEDA=['#19e8e0','#4f8cff','#b57bff','#ff2d9b','#ff66cc','#ffc65a'];
let uiS=1;

// La escala de la interfaz, como Interfaz.disponer: 1 a 1280 × 800, nunca menos de 0.78 (en un teléfono, fija).
function escala(){const w=window.vista?.w||innerWidth,h=window.vista?.h||innerHeight;uiS=w<=900?1.05:Math.max(.78,Math.min(3.2,Math.min(w/1280,h/800)));document.documentElement.style.setProperty('--u',uiS+'px');return uiS;}
addEventListener('resize',()=>{escala();miniaturas();});

// ── Las frases de la pizarra (geometria.py: explicar_*, subtitulos, cuenta_del_giro, frase_del_codigo) ──
function fijo(v,d=2){let t=(+v).toFixed(d);if(+t===0)t=(0).toFixed(d);return t.replace('-','−');}
const SUPER='⁰¹²³⁴⁵⁶⁷⁸⁹', superindice=n=>String(n).split('').map(d=>SUPER[+d]).join('');
function lugaresDistintos(n,a){const v=[];for(let k=0;k<n;k++){const x=((k*a)%360+360)%360;if(!v.some(w=>Math.abs(w-x)<.01||Math.abs(Math.abs(w-x)-360)<.01))v.push(x);}return v.length;}
function subtitulos(c){return{repetir:`${c.repeticiones} ${c.repeticiones===1?'vez':'veces'}`,rotar:`${grados(c.angulo)} cada una`,reflejar:`espejo a ${grados(c.eje)}`,escalar:`×${fijo(c.escala)} cada una`,simetria:'reparte la vuelta: 360° ÷ veces'};}
function cuentaDelGiro(c){const e=efectivo(c);if(e.n<2||e.angulo===0)return['Sin giro',false];const t=e.n*e.angulo;return[`${e.n} × ${grados(e.angulo)} ${igual(e.angulo,t)} ${grados(t)}`,vueltas(c)>0];}
function explicarRepetir(c){if(!c.repetir)return c.reflejar?'Repetir está apagado: cada figura aparece una vez, más su gemela del espejo.':'Repetir está apagado: cada figura aparece una sola vez.';
  const e=efectivo(c),n=e.n;if(n<2)return'Una sola copia. Sube el número para repetir tu figura.';
  if(e.angulo===0&&sinEscala(e))return`Cada figura se dibuja ${n} veces, pero en el mismo lugar. Enciende Rotar o Escalar para separarlas.`;
  return e.reflejar?`Cada figura que colocas se dibuja ${n} veces, y el espejo las duplica: ${2*n}.`:`Cada figura que colocas se dibuja ${n} veces.`;}
function explicarRotar(c){if(!c.rotar)return'Rotar está apagado: las copias no giran alrededor del eje.';const e=efectivo(c),n=e.n,a=e.angulo;
  if(n<2)return'Con una sola copia no hay giro que ver. Enciende Repetir y sube las repeticiones.';
  if(a===0)return sinEscala(e)?'Con 0° todas las copias caen en el mismo lugar. Mueve el ángulo para abrirlas en abanico.':'Con 0° las copias no giran: quedan en fila, cada una de otro tamaño. Mueve el ángulo para abrirlas.';
  const t=n*a,cuenta=`${n} repeticiones × ${grados(a)} ${igual(a,t)} ${grados(t)}`,v=vueltas(c);
  if(v){const cuantas=v===1?'una vuelta':`${v} vueltas`;if(!sinEscala(e))return`${cuenta}: completan ${cuantas}, en espiral porque cada copia cambia de tamaño.`;
    const l=lugaresDistintos(n,a);if(l<n)return`${cuenta}: completan ${cuantas}, pero solo hay ${l} lugares distintos y las copias se enciman.`;
    return v===1?`${cuenta}: completan una vuelta.`:`${cuenta}: completan ${v} vueltas y el patrón se cierra saltando de punta en punta.`;}
  if(t<360)return`${cuenta}: faltan ${grados(360-t)} para completar la vuelta.`;
  const completas=Math.floor(t/360);return`${cuenta}: ${completas===1?'una vuelta':`${completas} vueltas`} y sobran ${grados(t-completas*360)}.`;}
function explicarEscalar(c){if(!c.escalar)return'Escalar está apagado: todas las copias miden lo mismo.';const e=efectivo(c),n=e.n,s=e.escala;
  if(sinEscala(e))return'Escala ×1.00: todas las copias miden lo mismo. Mueve el deslizador.';
  if(n<2)return'Con una sola copia no se nota. Enciende Repetir y sube las repeticiones.';
  const ultima=s**(n-1),rumbo=s<1?'El patrón se encoge hacia el centro.':'El patrón crece hacia afuera.',resultado=ultima>=.005?`= ${num(ultima)}`:`≈ ${num(ultima,4)}`;
  return`×${fijo(s)} cada vez: la copia ${n} mide ${fijo(s)}${superindice(n-1)} ${resultado} veces la primera. ${rumbo}`;}
function gemelasNuevas(c){const lista=copias({codigo:c,semillas:S.semillas});let nuevas=0,total=0;
  S.semillas.forEach((s,i)=>{const d=lista.filter(q=>q.i===i&&!q.espejo),g=lista.filter(q=>q.i===i&&q.espejo);total+=g.length;
    for(const q of g)if(!d.some(o=>Math.abs(o.x-q.x)<1e-6&&Math.abs(o.y-q.y)<1e-6))nuevas++;});return[nuevas,total];}
function explicarReflejar(c){if(!c.reflejar)return'Reflejar está apagado. Enciéndelo para que cada figura tenga una gemela.';
  if(S.semillas.length){const [nuevas,total]=gemelasNuevas(c);if(total&&nuevas===0)return'Tu patrón ya tenía ese espejo: cada gemela cae justo sobre una copia. Mueve el eje para verlas separarse.';}
  const eje=((c.eje%180)+180)%180;
  if(eje===0)return'Espejo horizontal: cada punto (x, y) tiene un gemelo en (x, −y).';if(eje===90)return'Espejo vertical: cada punto (x, y) tiene un gemelo en (−x, y).';
  if(eje===45)return'Espejo diagonal: cada punto (x, y) tiene un gemelo en (y, x).';if(eje===135)return'Espejo diagonal: cada punto (x, y) tiene un gemelo en (−y, −x).';
  return`Espejo a ${grados(eje)}: cada figura tiene una gemela a la misma distancia, del otro lado.`;}
function explicarSimetriaDeUnToque(c){const n=efectivo(c).n;return n>=2&&vueltas(c)===1?`360° ÷ ${n} ${igual(360/n)} ${grados(360/n)}: ${n} partes iguales llenan la vuelta. Toca otro número para repartirla distinto.`:'Toca 3, 6, 8 o 12: cada botón reparte la vuelta en partes iguales (360° ÷ veces).';}
function explicarTotal(c,colocadas){const e=efectivo(c),n=e.n,por=n*(e.reflejar?2:1),cuenta=`${n} ${n===1?'repetición':'repeticiones'}${e.reflejar?' × 2 del espejo':''}`;
  return colocadas?`${colocadas} ${colocadas===1?'colocada':'colocadas'} × ${cuenta} = ${colocadas*por} figuras de luz.`:`Espacio vacío. Cada figura que coloques se convertirá en ${por}.`;}
function explicarSimetria(c){const e=efectivo(c),n=e.n;let l=n>=2&&e.angulo!==0&&sinEscala(e)?lugaresDistintos(n,e.angulo):0;const v=l*e.angulo/360;if(l<2||Math.abs(v-Math.round(v))>1e-6)l=0;
  if(e.reflejar)return l>=2?`Caleidoscopio: ${l} giros y ${l} espejos llevan cada figura al lugar de otra.`:'Simetría de espejo: un lado es el reflejo del otro.';
  if(l>=2)return`Simetría de giro: gira todo el patrón ${grados(360/l)} y cada figura cae en el lugar de otra.`;
  if(n>=2&&!sinEscala(e))return e.angulo!==0?'Espiral: cada copia gira y cambia de tamaño.':'Fila: cada copia cambia de tamaño sin girar.';
  if(n>=2&&e.angulo!==0)return'Aún sin simetría de giro: prueba cerrar la vuelta.';return'';}
function fraseDelCodigo(c){const p=[];if(c.repetir)p.push(`repetir ${c.repeticiones}`);if(c.rotar)p.push(`rotar ${grados(c.angulo)}`);if(c.reflejar)p.push(`reflejar en el eje de ${grados(c.eje)}`);if(c.escalar)p.push(`escalar ×${fijo(c.escala)}`);
  if(!p.length)return'Sin transformaciones';const f=p.join(', ');return f[0].toUpperCase()+f.slice(1);}

// ── El dibujo de cada regla, que cambia con su valor (pictograma_de_regla en pintor.py) ──
function pictograma(regla,c){const r=10,cx=12,cy=12,P=(g,rr)=>[Math.cos(g*rad)*rr,Math.sin(g*rad)*rr],f=v=>v.toFixed(2);
  const linea=(pts,cls='',cerrada=false)=>pts.length<2?'':`<path${cls?` class="${cls}"`:''} d="M${pts.map(([x,y])=>f(x)+' '+f(y)).join('L')}${cerrada?'Z':''}"/>`;
  const punto=(x,y,rr)=>`<circle class="p" cx="${f(x)}" cy="${f(y)}" r="${f(rr)}"/>`, aro=rr=>`<circle class="a" cx="12" cy="12" r="${f(rr)}"/>`;
  let s='';
  if(regla==='repetir'){const n=Math.max(1,c.repeticiones|0),radio=n===1?0:r*.8;if(n>1)s+=aro(radio);
    for(let k=0;k<n;k++){const [x,y]=P(90-k*360/n,radio);s+=punto(cx+x,cy-y,Math.max(.55,r*(n>14?.07:.1)));}}
  else if(regla==='rotar'){const px=cx-r*.45,py=cy+r*.35,largo=r*1.3,a=+c.angulo;s+=linea([[px,py],[px+largo,py]],'a');
    if(a>0){const pasos=Math.max(3,Math.floor(a/10)),arco=[];for(let i=0;i<=pasos;i++){const [x,y]=P(a*i/pasos,largo*.5);arco.push([px+x,py-y]);}s+=linea(arco,'f');
      if(a>=25){const t=a*rad,[ex,ey]=arco.at(-1),dx=-Math.sin(t),dy=-Math.cos(t),nx=Math.cos(t),ny=-Math.sin(t),k=r*.18;
        s+=linea([[ex-dx*k*.6+nx*k,ey-dy*k*.6+ny*k],[ex+dx*k*.5,ey+dy*k*.5],[ex-dx*k*.6-nx*k,ey-dy*k*.6-ny*k]],'f');}}
    const [x,y]=P(a,largo);s+=linea([[px,py],[px+x,py-y]])+punto(px+x,py-y,Math.max(.6,r*.1))+punto(px,py,Math.max(.55,r*.08));}
  else if(regla==='reflejar'){const [ex,ey]=P(c.eje,r*1.05);for(let i=-3;i<3;i++)s+=linea([[cx+ex*i/3,cy-ey*i/3],[cx+ex*(i+.5)/3,cy-ey*(i+.5)/3]],'f');
    for(const lado of [1,-1]){const tri=[[-.4,.22],[.4,.22],[-.4,.82]].map(([t,perp])=>{const [ax,ay]=P(c.eje,t*r),[nx,ny]=P(c.eje+90,perp*r*lado);return[cx+ax+nx,cy-ay-ny];});s+=linea(tri,lado>0?'':'a',true);}}
  else if(regla==='escalar'){const e=+c.escala;let lados;if(!c.escalar||Math.abs(e-1)<.02)lados=[.92,.66,.42];else{const mayor=Math.max(1,e**4);lados=[0,1,2].map(k=>.92*e**(2*k)/mayor);}
    lados.forEach((l,k)=>{const q=r*l;s+=linea([[cx-q,cy-q],[cx+q,cy-q],[cx+q,cy+q],[cx-q,cy+q]],k?'a':'',true);});}
  else{let n=c.repetir&&c.rotar&&c.repeticiones>=2&&vueltas(c)===1?c.repeticiones:6;n=Math.min(n,12);const radio=r*.86;s+=aro(radio);
    for(let k=0;k<n;k++){const [x,y]=P(90+k*360/n,radio);s+=linea([[cx,cy],[cx+x,cy-y]],'f')+punto(cx+x,cy-y,Math.max(.5,r*(n>8?.06:.08)));}s+=punto(cx,cy,Math.max(.5,r*.07));}
  return s;}

// ── Deslizadores: todo un arrastre se deshace de una vez (como en Python) ──
function deslizador(input,fn){let enCurso=false;input.addEventListener('input',()=>{fn(+input.value,!enCurso);enCurso=true;});input.addEventListener('change',()=>{enCurso=false;});}
function relleno(input){const a=+input.min,b=+input.max;input.style.setProperty('--pct',`${clamp((+input.value-a)/(b-a||1),0,1)*100}%`);}
function moverRegla(regla,v,primera){const val=NUMERO[regla],c=S.codigo;if(primera)recordar();
  if(val==='angulo'&&c.repeticiones>=2){const exacto=360/c.repeticiones;if(Math.abs(v-exacto)<=1.5)v=exacto;}   // imán: se pega al ángulo que cierra la vuelta
  const antes=c[val];ajustar(val,v);lente='';if(c[val]!==antes)sonar('paso');S.version++;enfocar(regla);actualizar();}

// ── Zona 2 · Transformaciones: cuatro reglas y «Simetría» ──
for(const regla of XREGLAS){const sim=regla==='simetria',card=document.createElement('div');card.className='xt';card.id='xt-'+regla;card.style.setProperty('--ac',`var(--${sim?'aqua':ACENTO[regla]})`);
  const cabeza=`${svgPicto(regla,S.codigo)}<span class="xt-nombre">${NOMBRES_X[regla]}<small class="xt-sub"></small></span><b class="xt-valor"></b>${sim?'':'<i class="xt-interruptor" aria-hidden="true"></i>'}`;
  const val=NUMERO[regla];
  const control=sim?`<div class="xt-simetrias">${SIMETRIAS.map(n=>{const largo=`${n} · ${grados(360/n)}`;return`<button type="button" data-simetria="${n}" aria-label="Simetría de ${n}: ${grados(360/n)}">${largo.length<=7?largo:n}</button>`;}).join('')}</div>`
    :`<div class="xt-control"><button type="button" class="xt-paso" aria-label="Menos ${NOMBRES[regla]}">−</button><input type="range" aria-label="${NOMBRES[regla]}" min="${LIMITES[val][0]}" max="${LIMITES[val][1]}" step="${PASOS[val]}"><button type="button" class="xt-paso" aria-label="Más ${NOMBRES[regla]}">+</button></div>`;
  card.innerHTML=(sim?`<div class="xt-cabeza">${cabeza}</div>`:`<button type="button" class="xt-cabeza" aria-pressed="false">${cabeza}</button>`)+control;
  $('x-tarjetas').append(card);
  if(sim)card.querySelectorAll('[data-simetria]').forEach(b=>b.onclick=()=>simetria(+b.dataset.simetria));
  else{card.querySelector('.xt-cabeza').onclick=()=>alternarRegla(regla);
    card.querySelectorAll('.xt-paso').forEach((b,i)=>b.onclick=()=>paso(regla,i?1:-1));
    deslizador(card.querySelector('input'),(v,primera)=>moverRegla(regla,v,primera));}}

// ── Zona 1 · El tamaño: con una figura elegida cambia el de ella; si no, el del pincel y el de la última puesta ──
function seleccionada(){const s=S.semillas[seleccion];return seleccion>=0&&s&&!s.puntos?s:null;}
function cambiarTamano(v,primera){if(primera)recordar();tocada();const sel=seleccionada();tamano=clamp(v,...LIMITES.tamano);
  if(sel)sel.tamano=clamp(v,LIMITES.tamano[0],1);else if(S.semillas.length)S.semillas.at(-1).tamano=tamano;S.version++;actualizar();}
$('x-tam').min=LIMITES.tamano[0];$('x-tam').max=LIMITES.tamano[1];deslizador($('x-tam'),cambiarTamano);
for(const [id,sentido] of [['x-menos',-1],['x-mas',1]])$(id).onclick=()=>{const sel=seleccionada();
  if(sel){recordar();sel.tamano=clamp(sel.tamano+sentido*SALTOS.tamano,LIMITES.tamano[0],1);S.version++;actualizar();}
  else cambiarTamano(tamano+sentido*SALTOS.tamano,true);};

// ── El tirador ↗ de la figura elegida: se arrastra y la figura crece o se achica bajo el dedo (manos.py · _estirar) ──
function estirador(){const t=$('tam');let agarre=null;
  t.onpointerdown=e=>{const s=seleccionada();if(!s)return;e.preventDefault();e.stopPropagation();t.setPointerCapture(e.pointerId);
    const p=punto(e),lejos=Math.max(1e-3,Math.hypot(p[0]-s.x,p[1]-s.y));
    agarre={id:e.pointerId,s,razon:s.tamano/lejos,movio:false,pegado:null,iguales:S.semillas.filter(o=>o!==s&&!o.puntos&&Math.abs(o.tamano-s.tamano)>.021).map(o=>o.tamano)};};
  t.onpointermove=e=>{if(!agarre||agarre.id!==e.pointerId)return;tocada();const s=agarre.s;if(!S.semillas.includes(s)){agarre=null;return;}
    const p=punto(e);let nuevo=clamp(agarre.razon*Math.hypot(p[0]-s.x,p[1]-s.y),LIMITES.tamano[0],1);
    const igual=agarre.iguales.find(v=>Math.abs(v-nuevo)<=.021);   // se pega al tamaño de otra figura
    if(igual!==undefined){nuevo=igual;if(agarre.pegado!==igual){aviso('Del mismo tamaño',1.6);sonar('paso');}agarre.pegado=igual;}else agarre.pegado=null;
    if(Math.abs(nuevo-s.tamano)<1e-9)return;if(!agarre.movio){recordar();agarre.movio=true;}s.tamano=nuevo;S.version++;};
  const fin=e=>{if(!agarre||agarre.id!==e.pointerId)return;const movio=agarre.movio;agarre=null;if(movio)actualizar();};
  t.onpointerup=fin;t.onpointercancel=fin;t.onclick=e=>e.preventDefault();}

// ── Consola: patrones para empezar (con su miniatura) y acciones ──
for(const p of PATRONES){const b=boton('x-muestras','',()=>cambio(()=>cargar(p)));b.dataset.patron=p.clave;b.innerHTML=`<canvas aria-hidden="true"></canvas><span>${p.nombre}</span>`;}
let tamMiniatura='';
function miniaturas(){if(!avanzado)return;const lista=all('#x-muestras canvas');if(!lista.length)return;const b=lista[0].getBoundingClientRect(),clave=`${Math.round(b.width)}x${Math.round(b.height)}`;
  if(!b.width||clave===tamMiniatura)return;tamMiniatura=clave;const d=Math.min(devicePixelRatio||1,2);
  PATRONES.forEach((p,i)=>{const cv=lista[i],c2=cv.getContext('2d');cv.width=Math.round(b.width*d);cv.height=Math.round(b.height*d);c2.setTransform(d,0,0,d,0,0);c2.fillStyle='#030208';c2.fillRect(0,0,b.width,b.height);
    const r=Math.min(b.width,b.height)*.47;c2.save();c2.translate(b.width/2,b.height/2);c2.scale(r,-r);
    try{pintar(c2,{semillas:p.semillas.map(polar),codigo:clone(p.codigo),ambiente:S.ambiente,estelas:false,vivo:false,rotacion:0,version:1},0,{radio:r*d});}catch{}
    c2.restore();});}
$('x-deshacer').onclick=()=>$('deshacer').click();$('x-limpiar').onclick=()=>$('limpiar').click();$('x-guardar').onclick=guardarImagen;
$('x-guias').onclick=()=>{guias=!guias;actualizar();};$('x-estelas').onclick=()=>{$('estelas').click();actualizar();};
$('x-completa').onclick=()=>$('completa').click();$('x-ocultar').onclick=()=>entrar('proyectar',true);
$('x-retos').onclick=()=>{retoActivo=!retoActivo;actualizar();};$('x-sonido').onclick=async()=>{await alternarSonido();actualizar();};
$('x-camara').onclick=alternarCamara;$('x-camara').hidden=!navigator.mediaDevices?.getUserMedia;
$('x-cerrar').onclick=()=>{if(S.codigo.repeticiones>=2){cambio(()=>{S.codigo.repetir=true;ajustar('angulo',360/S.codigo.repeticiones);});enfocar('rotar');actualizar();}};
$('x-pista').onclick=()=>aviso(RETOS[mision].pista,9);$('x-otro').onclick=()=>$('otra').click();
all('[data-giro]').forEach(b=>b.onclick=()=>{giro=+b.dataset.giro;actualizar();});
document.addEventListener('fullscreenchange',()=>actualizar());
function ocultarPista(){pista=false;}

// El rótulo más completo que quepa (como «Cerrar la vuelta: 360° ÷ 7 ≈ 51.43°» → «Cerrar la vuelta» → «Cerrar»).
function rotuloQueQuepa(b,opciones){const clave=opciones.join('|')+innerWidth;if(b.dataset.k===clave)return;b.dataset.k=clave;const caja=b.parentElement;
  for(const t of opciones){b.textContent=t;if(caja.scrollWidth<=caja.clientWidth+1)return;}}

// ── Poner al día la pantalla del explorador ──
let ultimoPicto='';
function explorador(){const c=S.codigo,clave=JSON.stringify(c);
  if(clave!==ultimoPicto){ultimoPicto=clave;for(const regla of REGLAS){const el=document.querySelector(`#regla-${regla} .picto`);if(el)el.innerHTML=pictograma(regla,c);}
    for(const regla of XREGLAS)$('xt-'+regla).querySelector('.picto').innerHTML=pictograma(regla,c);}
  all('[data-giro]').forEach(b=>pressed(b,+b.dataset.giro===giro));
  if(!avanzado)return;
  const e=efectivo(c),cada=e.n*(e.reflejar?2:1),sub=subtitulos(c),cerrada=c.repetir&&c.rotar&&c.repeticiones>=2&&vueltas(c)===1;
  texto('x-nombre',FIGURAS[figura].nombre);texto('x-copias',`×${cada} por figura`);
  const valores={repetir:String(c.repeticiones),rotar:grados(c.angulo),reflejar:grados(c.eje),escalar:`×${fijo(c.escala)}`,simetria:cerrada?`360° ÷ ${c.repeticiones}`:'abierta'};
  for(const regla of XREGLAS){const card=$('xt-'+regla),sim=regla==='simetria',on=sim||!!c[regla];
    card.classList.toggle('activa',on);card.classList.toggle('apagada',!on);card.classList.toggle('foco',tema===regla);
    card.querySelector('.xt-sub').textContent=sub[regla];card.querySelector('.xt-valor').textContent=valores[regla];
    if(!sim){pressed(card.querySelector('.xt-cabeza'),on);const inp=card.querySelector('input');if(document.activeElement!==inp||!inp.matches(':active'))inp.value=c[NUMERO[regla]];relleno(inp);}}
  const sel=seleccionada();$('x-tam').value=sel?Math.min(sel.tamano,LIMITES.tamano[1]):tamano;relleno($('x-tam'));
  // La pizarra: la figura, la cuenta del giro y la explicación de la regla que se está tocando
  texto('x-fig',FIGURAS[figura].nombre+':');texto('x-ecuacion',CONSTRUCCION[figura].formula);
  const [cuenta,cierra]=cuentaDelGiro(c);texto('x-giro',cuenta);$('x-giro').classList.toggle('cierra',cierra);
  const conBoton=c.repetir&&c.repeticiones>=2&&!(c.rotar&&Math.abs(c.angulo-360/c.repeticiones)<1e-6);
  $('x-cerrar').hidden=!conBoton;$('x-cierra').hidden=conBoton||!cierra;
  if(conBoton){const ex=360/c.repeticiones;rotuloQueQuepa($('x-cerrar'),[`Cerrar la vuelta: 360° ÷ ${c.repeticiones} ${igual(ex)} ${grados(ex)}`,'Cerrar la vuelta','Cerrar']);}
  $('x-explica').style.setProperty('--ac',COLOR_REGLA[tema]||'#66ebf2');
  $('x-reto').hidden=!retoActivo;$('x-frase').hidden=retoActivo;
  if(retoActivo){const hecho=completadas.has(claveDeMision(mision));texto('x-reto-titulo',`${hecho?'Logrado':'Reto'} ${mision+1} de ${RETOS.length} · ${RETOS[mision].mision}`);}
  else{const frases={repetir:explicarRepetir,rotar:explicarRotar,escalar:explicarEscalar,reflejar:explicarReflejar,simetria:explicarSimetriaDeUnToque},inf=textosDelInfinito();
    texto('x-frase',inf?[inf.cuenta,inf.otra].filter(Boolean).join('. '):(frases[tema]||explicarRotar)(c));if(inf)$('x-explica').style.setProperty('--ac','#b894ff');}
  const sim=explicarSimetria(c);texto('x-resumen',explicarTotal(c,S.semillas.length)+(sim?'  '+sim:''));
  // Las acciones
  pressed($('x-guias'),guias);pressed($('x-estelas'),S.estelas);pressed($('x-completa'),!!document.fullscreenElement);pressed($('x-retos'),retoActivo);pressed($('x-sonido'),sonido);pressed($('x-camara'),!!cam);
  $('x-deshacer').disabled=!historial.length;$('x-limpiar').disabled=!S.semillas.length;}

// ── La pizarra: un brazo recorre el contorno de la figura y deja ver cómo se construye (interfaz.py · _construccion) ──
function construccion(){const cv=$('x-construccion'),b=cv.getBoundingClientRect();if(!b.width)return;const d=Math.min(devicePixelRatio||1,2),w=Math.round(b.width*d),h=Math.round(b.height*d);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  const c2=cv.getContext('2d'),f=CONSTRUCCION[figura];c2.setTransform(d,0,0,d,0,0);c2.clearRect(0,0,b.width,b.height);if(!f)return;
  const cx=b.width/2,cy=b.height/2,Rc=Math.min(b.width,b.height)*.4,uiV=uiS*(window.vista?.k||1),g=Math.max(1,.85*uiV);
  const dur=6,pausa=1.6,avance=S.vivo?Math.min(1,((ahora()-construccionDesde)%(dur+pausa))/dur):1,barrido=Math.round(avance*360),a0=f.giro;
  const radio=i=>{const x=i/3,k=Math.floor(x),q=x-k;return f.r[Math.min(k,120)]*(1-q)+f.r[Math.min(k+1,120)]*q;};
  const pt=(gr,rr)=>[cx+Math.cos(gr*rad)*rr*Rc,cy-Math.sin(gr*rad)*rr*Rc];
  const lin=(pts,color,ancho)=>{c2.strokeStyle=color;c2.lineWidth=ancho;c2.beginPath();pts.forEach((p,i)=>i?c2.lineTo(...p):c2.moveTo(...p));c2.stroke();};
  const dot=(x,y,rr,color)=>{c2.fillStyle=color;c2.beginPath();c2.arc(x,y,rr,0,Math.PI*2);c2.fill();};
  c2.lineCap='round';c2.lineJoin='round';
  c2.strokeStyle='rgba(255,255,255,.22)';c2.lineWidth=g;c2.beginPath();for(let a=0;a<360;a+=12){c2.moveTo(...pt(a,1));c2.lineTo(...pt(a+6,1));}c2.stroke();
  lin([[cx-Rc*1.15,cy],[cx+Rc*1.15,cy]],'rgba(255,255,255,.12)',g);lin([[cx,cy-Rc*1.15],[cx,cy+Rc*1.15]],'rgba(255,255,255,.12)',g);
  const todo=[],hecho=[];for(let i=0;i<=360;i+=3){todo.push(pt(a0+i,f.r[i/3]));if(i<=barrido)hecho.push(pt(a0+i,f.r[i/3]));}
  lin(todo,'rgba(255,255,255,.16)',g);if(hecho.length>1){c2.shadowColor='#66ebf2';c2.shadowBlur=5;lin(hecho,'#66ebf2',Math.max(1.2,1.5*uiV));c2.shadowBlur=0;}
  let lectura;
  if(f.v.length){const n=f.v.length,alc=Math.min(n-1,Math.floor(barrido/(360/n)+1e-6));for(let i=0;i<=alc;i++)dot(...pt(f.v[i][0],f.v[i][1]),(i===alc?2.6:1.8)*uiV,LUZ);
    const [ang,rr]=f.v[alc];lectura=`vértice ${alc+1} de ${n}:  θ = ${grados(((ang%360)+360)%360)}  →  (x, y) = (${fijo(Math.cos(ang*rad)*rr)}, ${fijo(Math.sin(ang*rad)*rr)})`;}
  else{const ang=Math.floor(barrido/5)*5;lectura=`θ = ${ang}°  →  r = |sin(${num(f.petalos/2)} × ${ang}°)| = ${fijo(Math.abs(Math.sin(f.petalos*ang/2*rad)))}`;}
  const br=pt(a0+barrido,radio(barrido));lin([[cx,cy],br],'rgba(255,255,255,.7)',g);dot(...br,2.6*uiV,LUZ);
  texto('x-lectura',lectura);}

// ── Tocar fuera del disco: una onda de luz y un destello de seda (nucleo.py · sorpresas) ──
function destello(e){const b=canvas.getBoundingClientRect();destellos=destellos.slice(-5).concat([{x:(e.clientX-b.left-CX)/R,y:-(e.clientY-b.top-CY)/R,t:ahora(),k:cuantosDestellos++}]);seleccion=-1;sonar('paso');}
function dibujarDestellos(){const t=ahora();destellos=destellos.filter(d=>t-d.t<.9);if(!S.vivo)return;
  for(const d of destellos){const a=(t-d.t)/.9,sal=1-(1-a)**3,alfa=(1-a)**1.5,hilos=12,giroD=d.k*37;gtx.save();gtx.translate(d.x,d.y);gtx.lineCap='round';
    for(let i=0;i<hilos;i++){const g=(giroD+i*360/hilos)*rad,l0=.02+.05*sal,l1=.03+.24*sal;gtx.strokeStyle=SEDA[(i+d.k)%SEDA.length];gtx.globalAlpha=alfa*.9;gtx.lineWidth=1.7/R;
      gtx.beginPath();gtx.moveTo(Math.cos(g)*l0,Math.sin(g)*l0);gtx.lineTo(Math.cos(g)*l1,Math.sin(g)*l1);gtx.stroke();}
    gtx.globalAlpha=alfa*.55;gtx.strokeStyle='#fff';gtx.lineWidth=1/R;gtx.beginPath();gtx.arc(0,0,.04+.2*sal,0,Math.PI*2);gtx.stroke();gtx.restore();}
  gtx.globalAlpha=1;}

// ── Guardar imagen: el patrón, el título y la frase del código (nucleo.py · guardar_imagen) ──
function conAlfa(color,a){const m=/^#([0-9a-f]{6})$/i.exec(String(color).trim());if(!m)return`rgba(120,90,255,${a})`;const n=parseInt(m[1],16);return`rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;}
function guardarImagen(){try{const W2=1920,H2=1080,cv=document.createElement('canvas');cv.width=W2;cv.height=H2;const c2=cv.getContext('2d'),a=AMBIENTES.find(q=>q.clave===S.ambiente)||AMBIENTES[0];
  c2.fillStyle=a.fondo;c2.fillRect(0,0,W2,H2);
  for(const [x,y,col,al,rr] of [[.18,.12,a.nube[0],.2,.75],[.85,.92,a.nube[1],.14,.6]]){const gr=c2.createRadialGradient(x*W2,y*H2,0,x*W2,y*H2,rr*W2);gr.addColorStop(0,conAlfa(col,al));gr.addColorStop(1,conAlfa(col,0));c2.fillStyle=gr;c2.fillRect(0,0,W2,H2);}
  const Rp=H2*.39;c2.save();c2.translate(W2/2,H2*.48);c2.scale(Rp,-Rp);pintar(c2,S,reloj,{radio:Rp});c2.restore();
  const k=H2/810;c2.textBaseline='top';c2.fillStyle='rgba(245,242,255,.95)';c2.font=`${21*k}px Outfit, sans-serif`;c2.fillText('Laboratorio de códigos geométricos',30*k,H2-62*k);
  c2.fillStyle='rgba(199,189,230,.95)';c2.font=`${13.5*k}px Mono, monospace`;c2.fillText(fraseDelCodigo(S.codigo),30*k,H2-34*k);c2.textAlign='right';c2.fillText('Sala 1 · Tejiendo el cosmos · El Rehilete',W2-30*k,H2-34*k);
  const f=new Date(),dos=n=>String(n).padStart(2,'0'),nombre=`codigo-geometrico-${f.getFullYear()}${dos(f.getMonth()+1)}${dos(f.getDate())}-${dos(f.getHours())}${dos(f.getMinutes())}${dos(f.getSeconds())}.png`;
  cv.toBlob(blob=>{if(!blob)return aviso('No se pudo guardar la imagen.');const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=nombre;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);aviso(`Imagen guardada: ${nombre}`);},'image/png');}
  catch{aviso('No se pudo guardar la imagen.');}}

// ── Cámara (opcional): el movimiento frente a la cámara pinta figuras (camara_movimiento.py + gesto_de_camara) ──
async function alternarCamara(){
  if(cam){clearInterval(cam.reloj);cam.stream.getTracks().forEach(t=>t.stop());cam=null;actualizar();return;}
  try{const stream=await navigator.mediaDevices.getUserMedia({video:{width:320,height:240},audio:false}),v=$('camara');v.srcObject=stream;await v.play();
    const c=document.createElement('canvas');c.width=64;c.height=48;
    cam={stream,v,x:c.getContext('2d',{willReadFrequently:true}),anterior:null,cursor:null,pantalla:null,ultimo:null,puesta:-9,nuevo:true,visto:-9};cam.reloj=setInterval(leerCamara,50);
    aviso('Cámara encendida. Mueve las manos para pintar con luz. La imagen no se guarda.');}
  catch{aviso('No se encontró ninguna cámara o no hay permiso para usarla. El laboratorio sigue funcionando con el ratón o con el dedo.');}
  actualizar();}
function leerCamara(){if(!cam||cam.v.readyState<2)return;const {x}=cam;x.save();x.scale(-1,1);x.drawImage(cam.v,-64,0,64,48);x.restore();   // espejo: la mano a la derecha mueve el cursor a la derecha
  const d=x.getImageData(0,0,64,48).data,gris=new Float32Array(64*48);for(let i=0;i<gris.length;i++)gris[i]=.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2];
  if(cam.anterior){let n=0,sx=0,sy=0;for(let i=0;i<gris.length;i++)if(Math.abs(gris[i]-cam.anterior[i])>26){n++;sx+=i%64;sy+=Math.floor(i/64);}
    const energia=n/gris.length;if(n>=8&&energia>.006&&energia<.45)gestoDeCamara(sx/n/63,sy/n/47);else gestoDeCamara(null,null);}
  cam.anterior=gris;}
function gestoDeCamara(nx,ny){if(!cam||modo)return;const t=ahora();
  if(nx===null){if(t-cam.visto>.9){cam.cursor=null;cam.pantalla=null;cam.nuevo=true;}return;}
  cam.visto=t;const b=canvas.getBoundingClientRect(),x=(nx*innerWidth-b.left-CX)/R,y=-(ny*innerHeight-b.top-CY)/R;if(Math.hypot(x,y)>1)return;
  const previo=cam.pantalla,p=previo?[previo[0]+(x-previo[0])*.35,previo[1]+(y-previo[1])*.35]:[x,y];cam.pantalla=p;
  const a=-S.rotacion*rad,q=[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];cam.cursor=p;
  const separacion=Math.max(.05,tamano*1.7),lejos=!cam.ultimo||Math.hypot(q[0]-cam.ultimo[0],q[1]-cam.ultimo[1])>=separacion;
  if(lejos&&t-cam.puesta>.32&&S.semillas.length<MAX_SEMILLAS){if(cam.nuevo)recordar();cam.nuevo=false;cam.puesta=t;cam.ultimo=q;
    S.semillas.push({figura,x:q[0],y:q[1],tamano,giro:giroRadial(q[0],q[1]),color});S.version++;ocultarPista();actualizar();}}

escala();biblioteca();ambiente();actualizar();dimension();miniaturas();requestAnimationFrame(render);
