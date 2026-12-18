// Geometría del dibujo, del imán y de las misiones. Coordenadas del disco, +Y hacia arriba.
import { FIGURAS, MISIONES, RETOS } from './datos.js';

const RAD = Math.PI / 180;
const angulo = a => (a % 360 + 360) % 360;
const polar = (a, r) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD)];
const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ascendente = (a, b) => a - b;
const media = valores => valores.reduce((a, b) => a + b, 0) / valores.length;

// Reconocimiento. Se compara la vuelta completa sin importar cómo comenzó ni a qué velocidad.
const N = 96, VENTANA = 4;
const minimos = {
  circulo: .93, triangulo: .80, cuadrado: .86, rectangulo: .84, rombo: .84,
  pentagono: .90, hexagono: .92, octagono: .93, estrella: .62, flor: 0, corazon: .80, luna: .72
};
const lados = {circulo: 0, triangulo: 3, cuadrado: 4, rectangulo: 4, rombo: 4,
  pentagono: 5, hexagono: 6, octagono: 8};

function medidas(p) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, largo = 0;
  for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i];
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    if (i) largo += distancia(p[i-1], p[i]);
  }
  return {x: (x0+x1)/2, y: (y0+y1)/2, diagonal: Math.hypot(x1-x0, y1-y0), largo};
}

function repartir(p, n, cerrado) {
  const camino = cerrado ? [...p, p[0]] : p;
  const d = [0];
  for (let i = 1; i < camino.length; i++) d.push(d[i-1] + distancia(camino[i-1], camino[i]));
  const paso = d[d.length-1] / (cerrado ? n : n-1);
  let j = 1;
  return Array.from({length:n}, (_, i) => {
    const t = i * paso;
    while (j < d.length-1 && d[j] <= t) j++;
    const u = d[j] > d[j-1] ? (t - d[j-1]) / (d[j] - d[j-1]) : 0;
    const a = camino[j-1], b = camino[j];
    return [a[0] + u * (b[0]-a[0]), a[1] + u * (b[1]-a[1])];
  });
}

function suavizar(p, cerrado, veces = 1) {
  const n = p.length;
  for (let k = 0; k < veces; k++) {
    p = p.map(([x, y], i) => {
      if (!cerrado && (i === 0 || i === n-1)) return p[i];
      const a = p[(i+n-1)%n], b = p[(i+1)%n];
      return [(a[0]+2*x+b[0])/4, (a[1]+2*y+b[1])/4];
    });
  }
  return p;
}

// Recorta las colas si el dedo pasó de largo al cerrar el trazo.
function vuelta(p, diagonal, largo) {
  if (diagonal < 1e-9 || largo < 1.7 * diagonal) return null;
  const q = repartir(p, 120, false);
  let mejor = Infinity, ini = 0, fin = 0;
  for (let i = 0; i < 30; i++) {
    for (let j = 90; j < 120; j++) {
      const d = distancia(q[i], q[j]);
      if (d < mejor) { mejor = d; ini = i; fin = j; }
    }
  }
  return mejor <= .22 * diagonal ? q.slice(ini, fin+1) : null;
}

function libre(p, cerrado) {
  const {largo} = medidas(p);
  let fino;
  if (!cerrado && distancia(p[0], p[p.length-1]) > .94*largo) {
    fino = [p[0], p[p.length-1]];
  } else {
    const n = Math.min(cerrado ? 47 : 48, Math.max(8, Math.round(largo/.045)));
    fino = suavizar(repartir(p, n, cerrado), cerrado, 2);
    if (cerrado) fino.push(fino[0]);
  }
  const {x, y} = medidas(fino);
  const tamano = Math.max(.02, ...fino.map(q => distancia(q, [x, y])));
  const puntos = fino.map(([a, b]) => [+((a-x)/tamano).toFixed(4), +((b-y)/tamano).toFixed(4)]);
  return {figura:'libre', x, y, tamano, giro:0, puntos};
}

function giros(p) {
  return p.map(([x, y], i) => {
    const a = p[(i+N-VENTANA)%N], b = p[(i+VENTANA)%N];
    const u = x-a[0], v = y-a[1], w = b[0]-x, h = b[1]-y;
    return Math.atan2(u*h - v*w, u*w + v*h)/RAD;
  });
}

function esquinas(g, signo) {
  const orden = g.map((_, i) => i).filter(i => signo*g[i] > 31).sort((i, j) => signo*(g[j]-g[i]));
  const elegidas = [];
  for (const i of orden) {
    if (elegidas.every(j => Math.abs(i-j) >= 6 && Math.abs(i-j) <= N-6)) elegidas.push(i);
  }
  return elegidas;
}

// Frecuencia dominante de los giros. Distingue, por ejemplo, un octágono de un círculo.
function ritmo(g) {
  let mejor = 0, frecuencia = 0;
  for (let f = 3; f <= 10; f++) {
    let x = 0, y = 0;
    for (let i = 0; i < N; i++) {
      const t = 2 * Math.PI * i * f / N;
      x += g[i]*Math.cos(t);
      y += g[i]*Math.sin(t);
    }
    const amplitud = Math.hypot(x, y);
    if (amplitud > mejor) { mejor = amplitud; frecuencia = f; }
  }
  return mejor < .3*Math.abs(g.reduce((a,b) => a+b, 0)) ? 0 : frecuencia;
}

function centrar(p) {
  const x = media(p.map(q => q[0])), y = media(p.map(q => q[1]));
  const u = Float64Array.from(p, q => q[0]-x), v = Float64Array.from(p, q => q[1]-y);
  const radios = p.map((_, i) => Math.hypot(u[i], v[i])).sort(ascendente);
  const norma = Math.sqrt(radios.reduce((s, r) => s + r*r, 0));
  return {x, y, u, v, norma, radio:media(radios.slice(-N/8))};
}

const plantillas = new Map();
function plantilla(clave) {
  if (!plantillas.has(clave)) {
    let puntos = FIGURAS[clave]?.puntos;
    // En estas curvas el punto inicial o la profundidad del hueco afectan al desempate.
    // Se recupera la resolución del reconocedor de escritorio (medio grado por muestra).
    if (clave === 'corazon') {
      const curva = Array.from({length:720}, (_, i) => {
        const t = (719-i)*RAD/2;
        return [16*Math.sin(t)**3, 13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5];
      });
      const r = Math.max(...curva.map(([x,y]) => Math.hypot(x,y)));
      puntos = curva.map(([x,y]) => [x/r,y/r]);
    } else if (clave === 'circulo' || clave === 'flor') {
      puntos = Array.from({length:720}, (_, i) => polar(i/2, clave === 'circulo' ? 1 : Math.abs(Math.sin(3*i*RAD/2))));
    } else if (clave === 'estrella_ancha') {
      // A mano, las flores y las estrellas suelen tener entradas menos hondas.
      puntos = Array.from({length:10}, (_, i) => polar(90+i*36, i%2 ? .5 : 1));
    } else if (clave.startsWith('flor') && clave.length > 4) {
      const petalos = Number(clave.slice(4));
      puntos = Array.from({length:720}, (_, i) => polar(i/2, .62+.38*Math.abs(Math.sin(RAD*petalos*i/4))));
    }
    plantillas.set(clave, centrar(repartir(puntos, N, true)));
  }
  return plantillas.get(clave);
}

// Correlación circular compleja directa. Con 96 muestras se puede probar cada origen sin FFT.
function comparar(z, clave) {
  const p = plantilla(clave);
  let maximo = -1, giro = 0;
  for (let k = 0; k < N; k++) {
    let real = 0, imag = 0;
    for (let i = 0; i < N; i++) {
      const j = (i+k)%N;
      real += z.u[j]*p.u[i] + z.v[j]*p.v[i];
      imag += z.v[j]*p.u[i] - z.u[j]*p.v[i];
    }
    const magnitud = real*real + imag*imag;
    if (magnitud > maximo) { maximo = magnitud; giro = Math.atan2(imag, real); }
  }
  return {clave, parecido:Math.sqrt(maximo)/Math.max(z.norma*p.norma, 1e-12), giro};
}

function elegir(p, z) {
  const g = giros(p);
  const puntas = esquinas(g, 1), huecos = esquinas(g, -1);
  const interior = giros(suavizar(p, true, 4)).reduce((s, a) => s + Math.max(-a-9, 0), 0)/VENTANA;
  const n = puntas.length;
  if (huecos.length >= 3 || interior > 200) {
    const angulos = puntas.map(i => g[i]).sort(ascendente);
    const mediana = (angulos[Math.floor((n-1)/2)] + angulos[Math.floor(n/2)])/2;
    return comparar(z, n >= 3 && mediana > 96 ? 'estrella' : 'flor');
  }
  if (huecos.length || interior > 45) {
    const mejor = claves => claves.map(c => comparar(z, c)).reduce((a,b) => b.parecido > a.parecido ? b : a);
    const curva = mejor(['corazon','luna']);
    const mano = mejor(['flor5','flor6','flor7','flor8','estrella_ancha']);
    return mano.parecido > curva.parecido+.02
      ? comparar(z, mano.clave === 'estrella_ancha' ? 'estrella' : 'flor') : curva;
  }
  const f = ritmo(g);
  let eleccion, maximo = -1;
  for (const [clave, m] of Object.entries(lados)) {
    const candidato = comparar(z, clave);
    const cuentan = m ? Math.abs(m-n) <= 1 : n <= 2 || n >= 7;
    const periodica = f === m || (m === 8 && f === 7);
    const nota = candidato.parecido + (cuentan ? .008 : 0) + (periodica ? .012 : 0);
    if (nota > maximo) { maximo = nota; eleccion = candidato; }
  }
  return eleccion;
}

// null indica un toque. Corresponde a la interfaz decidir qué figura colocar o seleccionar.
export function reconocer(puntos) {
  const validos = puntos.filter(q => Number.isFinite(q?.[0]) && Number.isFinite(q?.[1]));
  const p = validos.filter((q, i) => !i || distancia(q, validos[i-1]) > 1e-6);
  if (p.length < 2) return null;
  const {diagonal, largo} = medidas(p);
  if (largo < .09) return null;
  const lazo = vuelta(p, diagonal, largo);
  if (!lazo) return libre(p, false);
  const contorno = suavizar(repartir(lazo, N, true), true);
  const area = contorno.reduce((s, [x, y], i) => {
    const [a, b] = contorno[(i+1)%N];
    return s + x*b - a*y;
  }, 0);
  if (area < 0) contorno.reverse();
  const z = centrar(contorno);
  const {clave, parecido, giro} = elegir(contorno, z);
  if (parecido < minimos[clave] || z.radio < 1e-9) return libre(lazo, true);
  const t = plantilla(clave);
  const tamano = z.radio/t.radio;
  const c = tamano*Math.cos(giro), s = tamano*Math.sin(giro);
  return {figura:clave, x:z.x-c*t.x+s*t.y, y:z.y-s*t.x-c*t.y, tamano, giro:angulo(giro/RAD)};
}

// Misiones. Las reglas apagadas toman su valor neutro, aunque el control recuerde otra cifra.
function efectivo(c) {
  return {n:c.repetir ? c.repeticiones : 1, a:c.rotar ? c.angulo : 0,
    escala:c.escalar ? c.escala : 1, reflejar:!!c.reflejar, eje:c.eje};
}

function tresDirecciones(n, a) {
  const direcciones = [];
  for (let k = 0; k < n; k++) {
    const grado = angulo(k*a);
    if (direcciones.every(g => Math.abs(angulo(grado-g+180)-180) >= .01)) direcciones.push(grado);
    if (direcciones.length >= 3) return true;
  }
  return false;
}

// El espejo tiene que crear al menos una copia que no esté ya encima de otra de la misma semilla.
function reflejoVisible(semillas, {n, a, escala, eje}) {
  const c = Math.cos(2*eje*RAD), s = Math.sin(2*eje*RAD);
  return semillas.some(({x, y}) => {
    const copias = Array.from({length:n}, (_, k) => {
      const [u, v] = polar(k*a, escala**k);
      return [u*x-v*y, v*x+u*y];
    });
    return copias.some(([u,v]) => {
      const rx = c*u+s*v, ry = s*u-c*v;
      return !copias.some(([px,py]) => Math.abs(px-rx) < 1e-6 && Math.abs(py-ry) < 1e-6);
    });
  });
}

const cerca = (valor, meta, ancho) => Math.max(0, 1-Math.abs(valor-meta)/ancho);
const llega = (valor, meta, ancho) => valor >= meta ? 1 : cerca(valor, meta, ancho);

export function progreso(S, indice, avanzadas = false) {
  const clave = (avanzadas ? RETOS : MISIONES)[indice]?.clave;
  const reglas = efectivo(S.codigo);
  const {n, a, escala, reflejar} = reglas;
  const hay = S.semillas.length > 0;
  const iguales = Math.abs(escala-1) <= 1e-6;
  const sinEscala = cerca(escala, 1, .25);
  function avance(logrado, ...partes) {
    const cumplida = hay && logrado;
    const porcentaje = cumplida ? 100 : Math.min(96, Math.round(100*media([Number(hay), ...partes])));
    return {porcentaje, cumplida};
  }
  function repartirVuelta(cantidad, grados, margenN, margenA) {
    return avance(n === cantidad && Math.abs(a-grados) <= .01 && iguales,
      cerca(n, cantidad, margenN), cerca(a, grados, margenA), sinEscala);
  }
  switch (clave) {
    case 'tres': return repartirVuelta(3, 120, 6, 100);
    case 'copo': return repartirVuelta(6, 60, 6, 60);
    case 'reloj': return repartirVuelta(12, 30, 10, 40);
    case 'estrella': return repartirVuelta(5, 144, 6, 90);
    case 'caleidoscopio': {
      const vueltas = n*a/360;
      const cierra = Math.round(vueltas) >= 1 && Math.abs(vueltas-Math.round(vueltas)) < 1e-6;
      return avance(reflejar && iguales && cierra && tresDirecciones(n,a) && reflejoVisible(S.semillas, reglas),
        llega(n, 3, 2), cierra ? 1 : .8*cerca(n*a, 360, 240), Number(reflejar), sinEscala);
    }
    case 'espiral': {
      const encoge = escala <= .95 + 1e-6;
      return avance(n >= 12 && a >= 9.99 && a <= 60.01 && encoge,
        llega(n, 12, 11), a >= 10 && a <= 60 ? 1 : Math.max(cerca(a, 10, 10), cerca(a, 60, 60)),
        encoge ? 1 : .6*cerca(escala, .95, .15));
    }
    case 'girasol': {
      const encoge = escala < 1-1e-6;
      return avance(n >= 16 && Math.abs(a-137.5) <= 1.01 && encoge,
        llega(n, 16, 15), cerca(a, 137.5, 60), Number(encoge));
    }
    case 'remolino':
      return avance(n >= 8 && a >= 19.99 && a <= 90.01 && escala >= 1.05-1e-6,
        llega(n, 8, 7), a >= 20 && a <= 90 ? 1 : Math.max(cerca(a, 20, 20), cerca(a, 90, 60)),
        llega(escala, 1.05, .3));
    default: return {porcentaje:0, cumplida:false};
  }
}

// Imán. Para tocar a una copia, se proyectan ambos contornos sobre la recta
// que une sus centros. El primer contacto ocurre entre un vértice y un lado.
// En esas coordenadas solo hay que medir a la misma altura en ambos contornos.
function girar(p, a, escala = 1) {
  const [c, s] = polar(a, escala);
  return p.map(([x,y]) => [c*x-s*y, s*x+c*y]);
}

function separacion(p, q, signo) {
  let mayor = 0;
  for (let j = 0; j < q.length; j++) {
    const [x,y] = q[j], [x1,y1] = q[(j+1)%q.length];
    const min = Math.min(y,y1)-1e-9, max = Math.max(y,y1)+1e-9;
    for (let i = 0; i < p.length; i++) {
      const v = p[i][1];
      if (v < min || v > max) continue;
      const lado = Math.abs(y1-y) < 1e-9 ? (signo > 0 ? Math.min(x,x1) : Math.max(x,x1))
        : x + (x1-x) * Math.max(0, Math.min(1, (v-y)/(y1-y)));
      mayor = Math.max(mayor, signo * (p[i][0] - lado));
    }
  }
  return mayor;
}

function contacto(p, q, d) {
  let puntas = false;
  for (let i = 0; i < p.length; i++) {
    const [x,y] = p[i], [u,v] = p[(i+1)%p.length];
    const largo = Math.hypot(u-x, v-y);
    const a = (u-x)/largo, b = (v-y)/largo;
    for (let j = 0; j < q.length; j++) {
      const [w,h] = q[j], siguiente = q[(j+1)%q.length];
      const dx = w+d-x, dy = h-y;
      if (dx*dx + dy*dy < .04**2) puntas = true;
      if (Math.abs(a*dy-b*dx) >= .02) continue;
      const ex = siguiente[0]-w, ey = siguiente[1]-h;
      const otro = Math.hypot(ex,ey);
      if (Math.abs(a*ey-b*ex) >= .03*otro) continue;
      const t0 = a*dx+b*dy, t1 = t0+a*ex+b*ey;
      const compartido = Math.min(largo, Math.max(t0,t1)) - Math.max(0, Math.min(t0,t1));
      if (compartido > Math.max(.06, .2*Math.min(largo,otro))) return 'lado con lado';
    }
  }
  return puntas ? 'punta con punta' : 'punta con lado';
}

const contactos = new Map();
function toque(s, {n, a, escala}) {
  const ficha = FIGURAS[s?.figura];
  if (!ficha || s.puntos || n < 2) return null;
  const radial = Math.hypot(s.x,s.y) < .03 ? 0 : Math.atan2(s.y,s.x)/RAD - 90;
  const propio = +angulo((s.giro ?? radial) - radial).toFixed(3);
  const clave = [s.figura, propio, n, a, escala].join('/');
  if (contactos.has(clave)) return contactos.get(clave);

  const vecinas = [];
  for (let k = 1; k < n; k++) {
    const factor = escala**k, giro = k*a;
    const [c, b] = polar(giro, factor);
    const distancia = Math.hypot(-b, c-1);
    if (distancia < 1e-6) continue;
    const direccion = Math.atan2(c-1, -b)/RAD;
    vecinas.push({factor, giro, direccion, distancia, tope:(1+factor)/distancia});
  }
  let mejor = null;
  for (const v of vecinas.sort((a,b) => b.tope-a.tope)) {
    if (mejor && v.tope <= mejor.razon) break;
    const p = girar(ficha.puntos, propio-v.direccion);
    const q = girar(p, v.giro, v.factor);
    const d = Math.max(separacion(p,q,1), separacion(q,p,-1));
    const razon = d/v.distancia;
    if (razon > 0 && (!mejor || razon > mejor.razon*(1+1e-6))) {
      const como = ficha.tipo === 'curva' || ficha.tipo === 'polar'
        ? 'sin encimarse' : contacto(p,q,d*(1+2e-4));
      mejor = {razon, como};
    }
  }
  if (contactos.size >= 512) contactos.delete(contactos.keys().next().value);
  contactos.set(clave, mejor);
  return mejor;
}

function direccionCercana(S, otras, reglas, r, rumbo, tolerancia) {
  const {n, a, escala, reflejar, eje} = reglas;
  const blancos = new Map();
  const redondear = v => +angulo(v).toFixed(3) % 360;
  function agregar(v, orden, texto) {
    const grados = redondear(v);
    if (!blancos.has(grados) || orden < blancos.get(grados).orden) {
      blancos.set(grados, {grados, orden, texto});
    }
  }
  if (reflejar) {
    const gira = Math.abs(a%360) > 1e-9 && Math.abs(escala-1) < 1e-9;
    for (let k = 0; k < (gira ? n : 1); k++) {
      for (const media of [0,180]) {
        agregar(eje-k*a/2+media, 0, k ? 'Se junta con su reflejo' : 'Sobre el espejo');
      }
    }
  } else if (!S.velocidad) {
    for (const v of [0,90,180,270]) {
      agregar(v-(S.rotacion || 0), 0, v%180 ? 'En el eje vertical' : 'En el eje horizontal');
    }
  }
  for (const s of otras) {
    if (Math.hypot(s.x,s.y) < .05) continue;
    const inicio = Math.atan2(s.y,s.x)/RAD;
    const orientaciones = new Set();
    for (let k = 0; k < n; k++) {
      const direccion = redondear(inicio+k*a);
      orientaciones.add(direccion);
      if (reflejar) orientaciones.add(redondear(2*eje-direccion));
    }
    const orden = [...orientaciones].sort(ascendente);
    for (let i = 0; i < orden.length; i++) {
      const v = orden[i], w = orden[i+1] ?? orden[0]+360;
      agregar(v, 1, 'En fila con otra figura');
      if (w-v > 1 && w-v <= 180) agregar((v+w)/2, 2, 'Justo en medio de dos');
    }
  }
  const alcance = Math.min(tolerancia/Math.max(r,.08)/RAD, .22*360/blancos.size, 10);
  let mejor;
  for (const candidato of blancos.values()) {
    const falta = Math.abs(angulo(rumbo-candidato.grados+180)-180);
    if (falta > alcance) continue;
    // A igual distancia (centésimas de grado), el eje tiene preferencia sobre fila y punto medio.
    const coste = Math.round(falta*100)*3+candidato.orden;
    if (!mejor || coste < mejor.coste || (coste === mejor.coste && falta < mejor.falta))
      mejor = {...candidato, coste, falta};
  }
  return mejor;
}

export function iman(S, indice, x, y, tolerancia = .042) {
  const r = Math.hypot(x,y);
  if (r <= 1.3*tolerancia) return {x:0, y:0, ayuda:'Al centro'};
  const reglas = efectivo(S.codigo);
  const otras = S.semillas.filter((s,i) => i !== indice && !s.puntos && s.figura !== 'libre');
  const movida = S.semillas[indice];
  const union = toque(movida, reglas);
  let mejor = Infinity, radio = r, ayuda = '';
  if (union) {
    const rt = union.razon*movida.tamano;
    if (rt >= .04 && rt <= 1.3 && Math.abs(r-rt) <= tolerancia) {
      mejor = Math.abs(r-rt)-.25*tolerancia;
      radio = rt;
      ayuda = 'Se tocan ' + union.como;
    }
  }
  const anillos = new Set();
  for (const s of otras) {
    let rk = Math.hypot(s.x,s.y);
    const n = Math.abs(reglas.escala-1) > 1e-9 ? reglas.n : 1;
    for (let k = 0; k < n; k++, rk *= reglas.escala) {
      if (rk < .05 || rk > 1.3 || Math.abs(r-rk) > tolerancia || anillos.has(rk.toFixed(4))) continue;
      anillos.add(rk.toFixed(4));
      if (Math.abs(r-rk) < mejor) {
        mejor = Math.abs(r-rk);
        radio = rk;
        ayuda = 'Mismo anillo';
      }
    }
  }
  const rumbo = Math.atan2(y,x)/RAD;
  const dir = radio >= .06 && direccionCercana(S, otras, reglas, radio, rumbo, tolerancia);
  if (dir) ayuda += ayuda ? ' · ' + dir.texto[0].toLowerCase() + dir.texto.slice(1) : dir.texto;
  if (!ayuda) return {x, y, ayuda};
  const [xs,ys] = polar(dir ? dir.grados : rumbo, radio);
  return {x:xs, y:ys, ayuda};
}
