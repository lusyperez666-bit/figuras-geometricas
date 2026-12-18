// Seda de luz. Las coordenadas y las reglas son las de geometria.py.
// Todo el tejido se calcula en el espacio local de la figura. Las copias
// comparten los hilos, incluso cuando cambian de tamaño o se reflejan.
import { FIGURAS, COLORES, PALETAS } from './datos.js';

const PI = Math.PI, VUELTA = 2 * PI, GRADO = PI / 180;
const unidad = x => Math.max(0, Math.min(1, x));
const fract = x => x - Math.floor(x);
const mezclar = (x, y, f) => x + (y - x) * f;
const suave = f => f * f * (3 - 2 * f);

export function copias(S) {
  const c = S.codigo, n = c.repetir ? c.repeticiones : 1;
  const paso = c.rotar ? c.angulo : 0, factor = c.escalar ? c.escala : 1;
  const a = Math.cos(2 * c.eje * GRADO), b = Math.sin(2 * c.eje * GRADO);
  const lista = [];
  S.semillas.forEach((s, i) => {
    for (let k = 0; k < n; k++) {
      const f = factor ** k, angulo = k * paso;
      const u = f * Math.cos(angulo * GRADO), v = f * Math.sin(angulo * GRADO);
      const x = u * s.x - v * s.y, y = v * s.x + u * s.y;
      const tamano = f * s.tamano, giro = (s.giro || 0) + angulo;
      lista.push({ x, y, tamano, giro, espejo: false, k, i });
      // M(eje) R(giro) = R(2 eje − giro) M(0), donde M(0) invierte Y.
      if (c.reflejar) lista.push({
        x: a * x + b * y, y: b * x - a * y, tamano,
        giro: 2 * c.eje - giro, espejo: true, k, i
      });
    }
  });
  return lista;
}

// Anchos, nudos de las curvas y proporciones de las hojas de motor.py.
// Los demás nudos coinciden con las esquinas de cada polígono.
const ANCHOS = {
  flor: .50, estrella: .42, luna: .55, circulo: .80, trapecio: .62,
  cometa: .58, ovalo: .66, cruz: .40, sol: .40, gota: .58, hoja: .50,
  trebol: .52, copo: .26, mariposa: .46, caracol: .52, rayo: .36
};
const NUDOS = {
  circulo: 8, corazon: 6, ovalo: 4, gota: 2, hoja: 2, trebol: 6,
  mariposa: 4, caracol: 4, flor: 12, luna: 5
};
const CUENTAS = { corazon: 2, gota: 1, hoja: 2, trebol: 3, caracol: 1 };
const HOJAS = {
  triangulo: [.42, 1.25], cuadrado: [.42, 1.25], pentagono: [.42, 1],
  hexagono: [.42, 5 / 6], octagono: [.42, .625], trapecio: [.42, .5],
  cometa: [.42, .45], ovalo: [.42, .6], gota: [.4, .35], hoja: [.42, .4],
  cruz: [.36, .22], sol: [.5, .26], trebol: [.36, .24], copo: [.17, 0],
  mariposa: [.2, .12], caracol: [.4, .3], rayo: [.2, .12], estrella: [.38, .26],
  flor: [.42, .30], corazon: [.42, .22], circulo: [.45, .5]
};

const mallas = new WeakMap();
let siguienteId = 0;

function contorno(s) {
  const libre = !!s.puntos, id = libre ? 'trazo' : s.figura;
  const puntos = libre ? s.puntos : FIGURAS[id]?.puntos;
  if (!puntos || puntos.length < 2) return;
  const vieja = mallas.get(puntos);
  if (vieja?.cantidad === puntos.length) return vieja;

  // Longitud acumulada. Así la punta avanza a la misma velocidad por una
  // arista y una curva, aunque las muestras estén desigualmente espaciadas.
  const n = puntos.length - Number(libre), largos = [0], perfil = new Path2D();
  perfil.moveTo(...puntos[0]);
  for (let j = 0; j < n; j++) {
    const [x, y] = puntos[j], [u, v] = puntos[(j + 1) % puntos.length];
    largos.push(largos[j] + Math.hypot(u - x, v - y));
    if (j + 1 < puntos.length) perfil.lineTo(u, v);
  }
  if (!libre) perfil.closePath();
  const largo = largos[n];
  if (!(largo > 0)) return;
  const curva = NUDOS[id], polygonal = !curva && !libre;
  const hilo = [], cuentas = [], ancho = .55 * (ANCHOS[id] ?? .75);
  const cada = id === 'copo' ? 6 : ['estrella', 'sol'].includes(id) ? 2 : 1;
  const puntaLuna = id === 'luna' ? largos[puntos.findIndex(([x, y]) => x > .72 && y < 0)] / largo : 0;
  for (let j = 0; j < n; j++) {
    const [x, y] = puntos[j], [u, v] = puntos[(j + 1) % puntos.length];
    const longitud = largos[j + 1] - largos[j];
    if (!longitud) continue;
    const pasos = polygonal ? Math.max(5, Math.round(160 * longitud / largo)) : 1;
    const dx = -(v - y) / longitud, dy = (u - x) / longitud;
    for (let h = 0; h < pasos; h++) {
      const f = h / pasos, t = (largos[j] + longitud * f) / largo;
      let nudo = polygonal ? j + f : (curva || 6) * t;
      if (puntaLuna) nudo = t < puntaLuna ? 3 * t / puntaLuna : 3 + 2 * (t - puntaLuna) / (1 - puntaLuna);
      const tau = PI * nudo;
      const anchoAqui = libre ? Math.sqrt(Math.max(0, Math.sin(PI * t))) : ancho * Math.sqrt(Math.abs(Math.sin(tau)));
      hilo.push({ x: mezclar(x, u, f), y: mezclar(y, v, f), t, tau, dx: dx * anchoAqui, dy: dy * anchoAqui });
    }
    if ((polygonal && j % cada === 0) || (id === 'flor' && j % (n / 6) === n / 12)
      || (CUENTAS[id] && j % (n / CUENTAS[id]) === 0)) cuentas.push([x, y, largos[j] / largo]);
  }
  const ultimo = libre ? puntos[n] : puntos[0];
  hilo.push({ x: ultimo[0], y: ultimo[1], t: 1, dx: 0, dy: 0, tau: 0 });
  const m = { clave: ++siguienteId, cantidad: puntos.length, id, perfil, ancho, hilo, cuentas, libre,
    hoja: libre || id === 'luna' ? null : HOJAS[id] || [.42, .8] };
  mallas.set(puntos, m);
  return m;
}

// Trozo exacto del contorno entre dos fracciones de su longitud.
function tramo(hilo, inicio, fin) {
  const p = new Path2D();
  let x, y;
  if (inicio < 0) p.addPath(tramo(hilo, inicio + 1, 1).p);
  inicio = Math.max(0, inicio);
  for (let j = 1; j < hilo.length; j++) {
    const a = hilo[j - 1], b = hilo[j];
    if (b.t <= inicio) continue;
    if (a.t <= inicio) {
      const f = (inicio - a.t) / (b.t - a.t);
      p.moveTo(mezclar(a.x, b.x, f), mezclar(a.y, b.y, f));
    }
    const q = Math.min(1, (fin - a.t) / (b.t - a.t));
    x = mezclar(a.x, b.x, q);
    y = mezclar(a.y, b.y, q);
    p.lineTo(x, y);
    if (b.t >= fin) break;
  }
  return { p, x, y };
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const color = c => 'rgb(' + c.map(x => Math.max(0, Math.min(255, Math.round(x)))).join(',') + ')';
const mezcla = (a, b, f) => a.map((v, i) => mezclar(v, b[i], f));
const IRIS = ['#19e8e0', '#4f8cff', '#9e6bff', '#ff2d9b', '#ff8ad1', '#ffb84d'].map(rgb);

function tono(paleta, k, t) {
  if (!paleta.arcoiris) return rgb(paleta.tonos[k % paleta.tonos.length]);
  const u = (1 - Math.abs(2 * fract(k * .105 + t * .0054) - 1)) * 4.999;
  return mezcla(IRIS[Math.floor(u)], IRIS[Math.floor(u) + 1], suave(fract(u)));
}

// Rotación en RGB alrededor del eje gris. Los hilos interiores toman el
// vecino que se acerca más al violeta sin perder el color de la semilla.
function girarTono(c, a) {
  const co = Math.cos(a), si = Math.sin(a) / Math.sqrt(3);
  const gris = (c[0] + c[1] + c[2]) / 3;
  return c.map((v, i) => Math.max(0, gris + (v - gris) * co + (c[(i + 2) % 3] - c[(i + 1) % 3]) * si));
}
function tintas(c) {
  const adelante = girarTono(c, .9), atras = girarTono(c, -.9);
  const violeta = v => (.45 * v[0] + .4 * v[1] + v[2]) / Math.hypot(...v);
  const interior = violeta(adelante) > violeta(atras) ? adelante : atras;
  return { c, interior, borde: color(c), tornasol: color(mezcla(c, interior, .48)) };
}

function linea(ctx, p, tinta, ancho, alfa) {
  ctx.lineWidth = ancho;
  ctx.strokeStyle = tinta;
  ctx.globalAlpha = unidad(alfa);
  ctx.stroke(p);
}

// Dos cintas entretejidas. Las posiciones áureas permiten reducir el número
// de hilos sin dejar huecos. El seno se anula en los vértices y los pétalos.
function tejer(ctx, m, tinta, r, t, cantidad, hoja) {
  const { c, interior } = tinta;
  const torsion = .7 * Math.sin(t * .37) + .25 * Math.sin(t * .91);
  const energia = 1 - .5 * hoja;
  const hilos = Math.max(2, Math.round(cantidad * energia));
  const paso = m.libre ? Math.min(.16, 7 / r) : 1;
  const ancho = Math.min(1.1, .79 + .0007 * r) / r;
  const brillo = m.libre ? .12 : .116 * Math.max(.8, Math.min(1.55, m.ancho * r * energia / (hilos * 1.8)));
  for (const a of m.hilo) {
    const s = a.t * VUELTA;
    a.centro = m.libre ? 0 : .4 + .075 * Math.sin(s * 3 + t * .31) + .055 * Math.cos(s - t * .23);
    const abre = .36 + .09 * Math.sin(2 * s + .32 * t) + .05 * Math.cos(5 * s - .14 * t);
    a.primera = abre * Math.sin(a.tau + torsion);
    a.segunda = .62 * abre * Math.cos(a.tau + torsion);
  }
  for (let h = 0; h < hilos; h++) {
    const otra = h % 2, lugar = 2 * fract(Math.floor(h / 2) * .618034 + .31) - 1;
    const p = new Path2D();
    for (let j = 0; j < m.hilo.length; j++) {
      const a = m.hilo[j];
      const ondula = .034 * Math.sin(2 * VUELTA * a.t + h * 3.3 + t * .37);
      const d = paso * (a.centro + ondula + (otra && !m.libre ? .18 : 0) + lugar * (otra ? a.segunda : a.primera));
      const x = a.x + a.dx * d, y = a.y + a.dy * d;
      if (j) p.lineTo(x, y);
      else p.moveTo(x, y);
    }
    if (!m.libre) p.closePath();
    const matiz = girarTono(mezcla(c, interior, otra ? .62 : .25), .31 * Math.sin(h * 2.6 + .2 * t));
    const luz = (.88 + .22 * Math.sin(h * 1.87 + t * .33)) * (otra ? .78 : 1);
    linea(ctx, p, color(h % 17 === 11 ? mezcla(matiz, [255, 184, 92], .65) : matiz), ancho, brillo * luz);
  }
  if (!hoja) return;

  // Hoja de seda. Interpolar la identidad y una semejanza mantiene la
  // forma exacta de la figura en cada hilo, con un giro interior retardado.
  const [escala, giro] = m.hoja;
  const n = Math.min(44, Math.max(6, Math.round(r * (1 - escala) / 5)));
  for (let j = 0; j < n; j++) {
    const f = (j + .8) / (n + .3), u = f * (.55 + .45 * f);
    const a = giro * (1 + .42 * Math.sin(t * .33 - 1.8 * f));
    const x = 1 - u + u * escala * Math.cos(a), y = u * escala * Math.sin(a);
    const luz = (.8 + .2 * Math.sin(3 * PI * f - t * .585)) * (j % 3 === 0 ? 1.5 : .75);
    const matiz = mezcla(c, interior, suave(unidad(f / .9)));
    ctx.save();
    ctx.transform(x, y, -y, x, 0, 0);
    linea(ctx, m.perfil, color(matiz), ancho / Math.hypot(x, y), hoja * .132 * luz * (1 - .5 * f));
    ctx.restore();
  }
}

// La seda cambia lentamente. Se comparte una textura por forma, tamaño y
// tono. El perfil vectorial, la punta y el latido sí avanzan cada fotograma.
const texturas = new Map();
const MAX_PIXELES = 5_000_000;
let pixeles = 0;

function seda(m, tinta, r, px, t, total) {
  const radio = Math.min(650, Math.round(2 ** (Math.ceil(Math.log2(r) * 3) / 3)));
  const clave = [m.clave, radio, tinta.borde].join('/');
  const hoja = m.hoja ? unidad((44 - total) / 32) * unidad((radio - 48) / 48) : 0;
  const cantidad = m.libre ? 9 : Math.min(48, Math.round(radio * m.ancho / 1.5));
  const instante = Math.floor(t * (total < 18 ? 15 : 8));
  let ficha = texturas.get(clave);
  if (!ficha) {
    const mitad = Math.ceil(radio * 1.12 + 4), lado = mitad * 2;
    while (pixeles + lado * lado > MAX_PIXELES || texturas.size >= 96) {
      const primera = texturas.keys().next().value;
      const vieja = texturas.get(primera);
      pixeles -= vieja.canvas.width ** 2;
      texturas.delete(primera);
      vieja.canvas.width = 1;
    }
    const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(lado, lado) : document.createElement('canvas');
    canvas.width = canvas.height = lado;
    ficha = { canvas, ctx: canvas.getContext('2d'), mitad, margen: mitad / radio };
    pixeles += lado * lado;
  }
  texturas.delete(clave);
  texturas.set(clave, ficha);
  if (ficha.instante !== instante || ficha.hoja !== hoja) {
    const { ctx, mitad } = ficha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, mitad * 2, mitad * 2);
    ctx.setTransform(radio, 0, 0, radio, mitad, mitad);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'lighter';
    tejer(ctx, m, tinta, radio, t, cantidad, hoja);
    ficha.hoja = hoja;
    ficha.instante = instante;
  }
  return ficha;
}

function neon(ctx, m, tinta, r, px, intensidad, avance, donde, destello, total) {
  const parcial = avance < 1 ? tramo(m.hilo, 0, avance) : null;
  const p = parcial?.p || m.perfil;
  const w = Math.min(.18, px / r) * (m.libre ? 1.55 : 1);
  const detalle = total < 128 && r >= 9;
  let canto = tinta.borde;
  if (detalle && r > 25) {
    const a = Math.cos(donde * VUELTA), b = Math.sin(donde * VUELTA);
    canto = ctx.createLinearGradient(-a, -b, a, b);
    canto.addColorStop(0, tinta.borde);
    canto.addColorStop(.52, tinta.tornasol);
    canto.addColorStop(1, tinta.borde);
  }
  if (detalle) linea(ctx, p, canto, w * 6.6, intensidad * .026);
  if (total < 290) linea(ctx, p, canto, w * 2.75, intensidad * .11);
  linea(ctx, p, canto, w * 1.15, intensidad * .55);

  if (!detalle) return;
  if (m.cuentas.length && r > 15) {
    const radio = w * 1.12;
    const joyas = new Path2D();
    for (const [x, y, t] of m.cuentas) {
      if (t > avance) break;
      joyas.moveTo(x + radio, y);
      joyas.arc(x, y, radio, 0, VUELTA);
    }
    ctx.fillStyle = '#fff0df';
    ctx.globalAlpha = unidad(.62 * intensidad * unidad((r - 15) / 28));
    ctx.fill(joyas);
  }
  if (!parcial && !destello) return;
  const fin = parcial ? avance : donde;
  const limite = m.libre || parcial ? 0 : -1;
  const cola = tramo(m.hilo, Math.max(limite, fin - .083), fin);
  const punta = tramo(m.hilo, Math.max(limite, fin - .024), fin);
  linea(ctx, cola.p, tinta.borde, w * 2, intensidad * .21);
  linea(ctx, punta.p, '#fff4fe', w * 1.45, intensidad * .54);
  linea(ctx, punta.p, tinta.borde, w * 4.6, intensidad * .16);
  if (parcial) {
    ctx.fillStyle = '#fff8f1';
    ctx.globalAlpha = unidad(intensidad);
    ctx.beginPath();
    ctx.arc(parcial.x, parcial.y, 1.9 * w, 0, VUELTA);
    ctx.fill();
  }
}

export function pintar(ctx, S, t, opciones = {}) {
  const radio = opciones.radio;
  const trazo = unidad(opciones.trazo ?? 1);
  if (!S.semillas.length || trazo === 0 || !(radio > 0)) return;
  const vivas = S.vivo !== false;
  if (!vivas) t = 0;
  const lista = copias(S);
  const c = S.codigo, n = c.repetir ? c.repeticiones : 1;
  const cuenta = n * (c.reflejar ? 2 : 1);
  const retraso = Math.min(.1 * (n - 1), .85) / .65;
  const px = Math.max(.95, Math.min(2.35, radio / 260));
  const figuras = S.semillas.map(s => {
    const paleta = COLORES[s.color] || PALETAS[s.color] || COLORES.duo;
    const cerca = Math.hypot(s.x, s.y) < .05;
    const juntas = (!c.rotar || !c.angulo) && (!c.escalar || c.escala === 1);
    const fuerza = juntas ? 1 / n : cerca ? Math.min(1, 1.4 / Math.sqrt(cuenta)) : 1;
    return { m: contorno(s), paleta, fuerza, tonos: new Map() };
  });
  const peso = opciones.peso;
  const total = peso ? S.semillas.length * 3 : lista.length;
  const velo = peso ? 1 : Math.max(.5, Math.min(1, (6 / cuenta) ** .35));
  const brillo = ctx.globalAlpha * Math.min(1, (90 / total) ** .58);
  ctx.save();
  ctx.rotate((S.rotacion || 0) * GRADO);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const copia of lista) {
    const { x, y, tamano, giro, espejo, k, i } = copia;
    const pesoCopia = peso ? unidad(peso(copia)) : 1;
    if (!pesoCopia || tamano * radio < .52) continue;
    const { m, paleta, fuerza, tonos } = figuras[i];
    if (!m) continue;
    const fase = i * 2.39996, turno = k / n;
    const ola = vivas ? Math.sin(t * .9 + fase - turno * VUELTA) : 0;
    const escala = tamano * (1 + .013 * ola);
    const r = tamano * radio;
    const avance = trazo === 1 ? 1 : unidad(trazo * (1 + retraso) - retraso * k / Math.max(n - 1, 1));
    if (avance <= 0) continue;
    const dibujado = Math.min(1, 1.03 * (1 - (1 - avance) ** 2));
    const luz = brillo * fuerza * pesoCopia * (1 + .2 * ola);
    const indice = paleta.arcoiris ? k : k % paleta.tonos.length;
    if (!tonos.has(indice)) tonos.set(indice, tintas(tono(paleta, k, t)));
    const tinta = tonos.get(indice);
    const u = escala * Math.cos(giro * GRADO), v = escala * Math.sin(giro * GRADO);
    ctx.save();
    ctx.transform(u, v, espejo ? v : -v, espejo ? -u : u, x, y);
    if (r >= 8 && avance > .48 && total <= 128) {
      const sedaLocal = seda(m, tinta, r, px, t, total);
      const q = sedaLocal.margen;
      ctx.globalAlpha = unidad(luz * velo * suave(unidad((avance - .48) / .52)));
      ctx.drawImage(sedaLocal.canvas, -q, -q, 2 * q, 2 * q);
    }
    const donde = fract(t * .09 - turno + fase / VUELTA);
    neon(ctx, m, tinta, r, px, luz, dibujado, donde, vivas, total);
    ctx.restore();
  }
  ctx.restore();
}
