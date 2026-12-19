// Los tres recorridos del laboratorio. Las coordenadas, también en los lienzos
// auxiliares, se miden en radios del disco con la Y positiva hacia arriba.
import { FIGURAS } from './datos.js';
import { pintar } from './motor.js';

const RAD = Math.PI / 180, TAU = 2 * Math.PI;
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = x => (x = limitar(x), x * x * (3 - 2 * x));
const corto = a => a - 360 * Math.floor((a + 180) / 360);
const numero = x => String(+x.toFixed(2));
const miles = x => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function regla({ codigo: c }) {
  const n = c.repetir ? c.repeticiones : 1;
  return { n, angulo: c.rotar && n > 1 ? c.angulo : 0,
    escala: c.escalar && n > 1 ? c.escala : 1, espejo: c.reflejar, eje: c.eje };
}

function avance(S, op, entrada, final, salida) {
  if (S.vivo === false) return 1;
  const edad = op.tiempo ?? entrada;
  return limitar(Math.min(edad / entrada, 1 - (op.salida ??
    (op.auto ? 1 - (final - edad) / salida : 0))));
}

function lienzo(lado, leer = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = lado;
  return canvas.getContext('2d', { willReadFrequently: leer });
}

function imagen(ctx, canvas, radio = 1, alfa = 1) {
  if (alfa <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= limitar(alfa);
  ctx.scale(1, -1);
  ctx.drawImage(canvas, -radio, -radio, 2 * radio, 2 * radio);
  ctx.restore();
}

function clave(S) {
  const c = S.codigo;
  return [S.version, S.semillas.length, S.ambiente, S.vivo, S.estelas,
    c.repetir, c.repeticiones, c.rotar, c.angulo, c.escalar, c.escala, c.reflejar, c.eje].join('/');
}

// La loseta conserva el color y los hilos que dibuja el motor. El giro de toda
// la obra se aplica al final para que los espejos giren con ella.
let sello, firmaSello, edicion = 0;
function textura(S, t, radio, lado, fps) {
  const firma = [clave(S), lado, radio, S.vivo && fps ? Math.floor(t * fps) : 0].join(':');
  if (firmaSello !== firma) {
    if (!sello || sello.canvas.width !== lado) sello = lienzo(lado);
    const px = lado / (2 * radio);
    sello.setTransform(1, 0, 0, 1, 0, 0);
    sello.clearRect(0, 0, lado, lado);
    sello.setTransform(px, 0, 0, -px, lado / 2, lado / 2);
    pintar(sello, { ...S, rotacion: 0, estelas: false }, t, { radio: px });
    firmaSello = firma;
    edicion++;
  }
  return sello.canvas;
}

// ── Cosmos · disco de Poincaré ──────────────────────────────────────────
// Los cuatro mosaicos grandes prefieren un divisor del número de copias.
// q es par para que los reflejos alrededor de un vértice cierren el ciclo.
const losetas = new Map();
function loseta(n) {
  const p = n <= 2 ? 6 : n <= 8 ? n :
    [6, 8, 7, 5].find(k => n % k === 0) ?? (n % 2 === 0 || n % 3 === 0 ? 6 : 7);
  if (losetas.has(p)) return losetas.get(p);
  const q = p === 3 ? 8 : p === 4 ? 6 : 4;
  const a = Math.PI / p, b = Math.PI / q;
  const k = 1 / Math.sqrt(Math.cos(b) ** 2 - Math.sin(a) ** 2);
  const d = k * Math.cos(b), rho = k * Math.sin(a);
  const vertice = Math.sqrt(Math.cos(a + b) / Math.cos(a - b));
  const lados = new Float64Array(16);
  for (let j = 0; j < p; j++) {
    lados[2 * j] = d * Math.cos(TAU * j / p);
    lados[2 * j + 1] = d * Math.sin(TAU * j / p);
  }
  const geo = { p, q, lados, ladosGL: Float32Array.from(lados), rho,
    rho2: rho * rho, apotema: d - rho, vertice };
  losetas.set(p, geo);
  return geo;
}

function vista(S, op) {
  const { n, escala } = regla(S), g = loseta(n);
  const giro = RAD * (S.rotacion || 0), c = Math.cos(giro), s = Math.sin(giro);
  let alcance = 0;
  for (const f of S.semillas) alcance = Math.max(alcance, Math.hypot(f.x, f.y) + f.tamano);
  const radio = limitar(alcance * Math.max(1, escala ** (n - 1)) || 1, .55, 1.3);
  const m = avance(S, op, 2.6, 8.5, 1.6);
  const fundido = suave(m / .3), abrir = suave((m - .3) / .7);
  const zoom = (radio / g.vertice) ** (1 - abrir);
  const [x, y] = op.camara || [0, 0];
  let ax = c * x + s * y, ay = c * y - s * x;
  if (op.auto && S.vivo !== false) {
    // El acto dura 8.5 s. Antes de cerrarse, el centro regresa a casa.
    const edad = op.tiempo || 0, tramo = limitar(edad - 1, 0, 5.1);
    const paso = .42 * tramo * suave(tramo / 2) * (1 - suave((edad - 6.1) / 1.1));
    const rumbo = .5 + .15 * tramo;
    ax = Math.tanh(.5 * paso) * Math.cos(rumbo);
    ay = Math.tanh(.5 * paso) * Math.sin(rumbo);
  }
  const ajuste = .96 / Math.max(.96, Math.hypot(ax, ay));
  return { ...g, radio, giro, c, s, zoom, fundido, abrir,
    ax: ax * ajuste, ay: ay * ajuste, lineas: (S.semillas.length ? .10 : .45) * abrir };
}

// Inversa de (z+a)/(1+conj(a)z), seguida de inversiones en los lados.
// El detector y el dibujo sin WebGL usan exactamente el mismo pliegue.
function doblar(g, x, y, salida) {
  const dx = x - g.ax, dy = y - g.ay;
  const u = 1 - g.ax * x - g.ay * y, v = g.ay * x - g.ax * y;
  const div = 1 / (u * u + v * v);
  x = (dx * u + dy * v) * div;
  y = (dy * u - dx * v) * div;
  const l = g.lados;
  for (let paso = 0; paso < 48; paso++) {
    let k = 0, mayor = x * l[0];
    for (let j = 2; j < g.p * 2; j += 2) {
      const h = x * l[j] + y * l[j + 1];
      if (h > mayor) { mayor = h; k = j; }
    }
    const vx = x - l[k], vy = y - l[k + 1], d2 = vx * vx + vy * vy;
    if (d2 >= g.rho2 * (1 - 1e-12)) {
      salida.x = x; salida.y = y; salida.d2 = d2; salida.par = paso % 2;
      return true;
    }
    x = l[k] + vx * (g.rho2 / d2);
    y = l[k + 1] + vy * (g.rho2 / d2);
  }
  return false;
}

export function aLoseta(x, y, S, op = {}) {
  const g = vista(S, op), z = {};
  if (x * x + y * y >= Math.min(1, g.zoom * g.zoom)) return null;
  if (g.fundido < .5) return [x, y];
  if (!doblar(g, (g.c * x + g.s * y) / g.zoom, (g.c * y - g.s * x) / g.zoom, z)) return null;
  const k = g.radio / g.vertice;
  return [(g.c * z.x - g.s * z.y) * k, (g.s * z.x + g.c * z.y) * k];
}

// Fragmento WebGL 2 del mosaico. La derivada del movimiento hiperbólico da
// el nivel de detalle, incluso a ambos lados de un espejo o cerca del borde.
const VERTICE = `#version 300 es
out vec2 p;
void main() {
  p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p,0.,1.);
}`;
const MOSAICO = `#version 300 es
precision highp float;
in vec2 p;
out vec4 frag;
uniform sampler2D patron;
uniform vec2 lados[8], camara;
uniform int cantidad;
uniform vec3 geo;
uniform vec4 estilo;
uniform float zoom;
vec3 seda(float h) {
  const vec3 cs[6] = vec3[6](vec3(.1,.91,.88),vec3(.22,.5,1.),vec3(.6,.4,1.),
                            vec3(1.,.22,.66),vec3(1.,.52,.82),vec3(1.,.72,.3));
  float x = (1.-abs(fract(h)*2.-1.))*4.9999;
  int i = int(x);
  return mix(cs[i],cs[i+1],smoothstep(0.,1.,fract(x)));
}
void main() {
  frag = vec4(0.);
  float disco = length(p);
  if (disco >= min(1.,zoom)) return;
  vec2 w = p / zoom;
  vec2 a = w - camara;
  vec2 b = vec2(1.-dot(w,camara),camara.y*w.x-camara.x*w.y);
  vec2 z = vec2(dot(a,b),a.y*b.x-a.x*b.y)/dot(b,b);
  float d2 = 0., par = 0.;
  for (int paso=0; paso<48; paso++) {
    vec2 c = lados[0];
    float mayor = dot(z,c);
    for (int i=1; i<8; i++) {
      if (i>=cantidad) break;
      float h = dot(z,lados[i]);
      if (h>mayor) { mayor=h; c=lados[i]; }
    }
    vec2 v = z-c;
    d2 = dot(v,v);
    if (d2 >= geo.x*(1.-1.e-6)) break;
    z = c + v*(geo.x/d2);
    par = 1.-par;
  }
  float r=length(w), cerca=max(1.-r*r,1.e-6);
  float escala=max(1.-dot(z,z),1.e-6)/cerca;
  float tam=2.*geo.z*estilo.x/escala;
  float lod=max(0.,log2(escala*float(textureSize(patron,0).x)/(2.*geo.y*estilo.x))-.5);
  vec3 luz=textureLod(patron,.5+.5*z/geo.y,lod).rgb;
  float lejos=log((1.+r)/max(1.-r,1.e-6));
  float tinte=.34*(1.-exp(-.55*lejos)+.25*par);
  vec3 tono=seda(.02-.012*estilo.z+.085*lejos+.11*par);
  luz=mix(luz,max(luz.r,max(luz.g,luz.b))*tono,tinte);
  luz*=smoothstep(2.5,26.,tam)*exp2(.25*min(6.,lod));
  float e=(sqrt(d2)-sqrt(geo.x))*estilo.x/escala;
  luz+=vec3(.6,.8,1.)*estilo.y*exp(-.78*e*e)*smoothstep(7.8,57.2,tam);
  luz*=pow(cerca,.4)*(1.-smoothstep(1.-max(.001,.1*(1.-estilo.w)),1.,disco));
  frag=vec4(luz,min(1.,max(luz.r,max(luz.g,luz.b))));
}`;

function iniciarGL() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const programa = gl.createProgram();
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, MOSAICO]]) {
    const shader = gl.createShader(tipo);
    gl.shaderSource(shader, fuente);
    gl.compileShader(shader);
    gl.attachShader(programa, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    gl.deleteProgram(programa);
    return null;
  }
  gl.useProgram(programa);
  const uniforme = nombre => gl.getUniformLocation(programa, nombre);
  const u = ['lados[0]', 'cantidad', 'camara', 'geo', 'estilo', 'zoom'].map(uniforme);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let ultima = -1;
  return (g, patron, lado, t) => {
    if (gl.isContextLost()) return null;
    if (canvas.width !== lado || canvas.height !== lado) {
      canvas.width = canvas.height = lado;
      gl.viewport(0, 0, lado, lado);
    }
    if (ultima !== edicion) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, patron);
      gl.generateMipmap(gl.TEXTURE_2D);
      ultima = edicion;
    }
    gl.uniform2fv(u[0], g.ladosGL);
    gl.uniform1i(u[1], g.p);
    gl.uniform2f(u[2], g.ax, g.ay);
    gl.uniform3f(u[3], g.rho2, g.vertice, g.apotema);
    gl.uniform4f(u[4], lado * .5 * g.zoom, g.lineas, t, g.abrir);
    gl.uniform1f(u[5], g.zoom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
}

// Sin WebGL también se resuelve el disco de Poincaré. Se conserva el mapa de
// píxeles mientras la cámara está quieta. Las copias finas leen mipmaps 2D.
let cpu, gpu;
function cosmos2D(g, patron, lado) {
  const n = Math.min(448, lado), radio = n * .5 * g.zoom;
  if (!cpu || cpu.n !== n) {
    const ctx = lienzo(n), dimensiones = [512, 256, 128, 64, 32, 16, 8];
    cpu = { n, ctx, imagen: ctx.createImageData(n, n),
      indices: new Uint32Array(n * n), luz: new Float32Array(n * n),
      bordes: new Uint8Array(n * n), tinte: new Uint8Array(n * n),
      mapas: dimensiones.map(tam => lienzo(tam, true)) };
  }
  const { ctx, imagen, indices, luz, bordes, tinte, mapas } = cpu;
  if (cpu.edicion !== edicion) {
    let fuente = patron;
    cpu.datos = mapas.map(m => {
      const l = m.canvas.width;
      m.fillStyle = '#000';
      m.fillRect(0, 0, l, l);
      m.drawImage(fuente, 0, 0, l, l);
      fuente = m.canvas;
      return m.getImageData(0, 0, l, l).data;
    });
    cpu.edicion = edicion;
    cpu.cambio = true;
  }
  const firma = [g.p, g.zoom, g.ax, g.ay, g.lineas].join('/');
  if (cpu.firma !== firma) {
    const z = {};
    indices.fill(0);
    for (let i = 0; i < n * n; i++) {
      const x = (i % n + .5 - .5 * n) / radio;
      const y = (.5 * n - (i / n | 0) - .5) / radio;
      const cerca = 1 - x * x - y * y;
      if (cerca <= 0 || !doblar(g, x, y, z)) continue;
      const escala = (1 - z.x * z.x - z.y * z.y) / cerca;
      const tam = 2 * g.apotema * radio / escala;
      const lod = limitar(Math.floor(Math.log2(256 * escala / (g.vertice * radio))), 0, 6);
      const l = 512 >> lod;
      const u = limitar(Math.floor((1 + z.x / g.vertice) * .5 * l), 0, l - 1);
      const v = limitar(Math.floor((1 - z.y / g.vertice) * .5 * l), 0, l - 1);
      const peso = cerca ** .4, e = (Math.sqrt(z.d2) - g.rho) * radio / escala;
      indices[i] = ((lod + 1) << 24) + (v * l + u) * 4;
      luz[i] = peso * 2 ** (.25 * lod) * suave((tam - 2.5) / 23.5);
      bordes[i] = 255 * g.lineas * peso * Math.exp(-.78 * e * e) * suave((tam - 7.8) / 49.4);
      tinte[i] = 55 * (1 - cerca) + 14 * z.par;
    }
    cpu.firma = firma;
    cpu.cambio = true;
  }
  if (cpu.cambio) {
    const pix = imagen.data;
    for (let i = 0, j = 0; i < indices.length; i++, j += 4) {
      const k = indices[i];
      if (!k) { pix[j + 3] = 0; continue; }
      const d = cpu.datos[(k >> 24) - 1], u = k & 0xffffff;
      const b = bordes[i], f = tinte[i] / 255, l = luz[i];
      const pico = Math.max(d[u], d[u + 1], d[u + 2]) * f;
      pix[j] = ((1 - f) * d[u] + .78 * pico) * l + .6 * b;
      pix[j + 1] = ((1 - f) * d[u + 1] + .48 * pico) * l + .8 * b;
      pix[j + 2] = ((1 - f) * d[u + 2] + pico) * l + b;
      pix[j + 3] = 255;
    }
    ctx.putImageData(imagen, 0, 0);
    cpu.cambio = false;
  }
  return ctx.canvas;
}

function cosmos(ctx, S, t, op) {
  const g = vista(S, op), { p, q, fundido } = g;
  if (fundido < 1) {
    ctx.save();
    ctx.globalAlpha *= 1 - fundido;
    pintar(ctx, S, t, { radio: op.radio });
    ctx.restore();
  }
  if (fundido > 0) {
    const lado = limitar(2 * Math.ceil(op.radio), 256, 1440);
    if (gpu === undefined) {
      try { gpu = iniciarGL(); } catch { gpu = null; }
    }
    const tam = limitar(64 * Math.ceil(lado * g.radio / 64), 256, gpu ? 1280 : 640);
    const patron = textura(S, t, g.radio, tam, gpu ? 24 : 12);
    const disco = gpu?.(g, patron, lado, S.vivo ? t : 0) || cosmos2D(g, patron, lado);
    ctx.save();
    ctx.rotate(g.giro);
    imagen(ctx, disco, 1, fundido);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= .55 * g.abrir;
    ctx.strokeStyle = '#99ccff';
    ctx.lineWidth = 1.3 / op.radio;
    ctx.beginPath();
    ctx.arc(0, 0, 1 - .5 / op.radio, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  return { titulo: op.auto ? 'Mundo curvo' : 'Cosmos',
    cuenta: op.auto ? `Losetas de ${p} lados · ${q} por esquina` : `${q} × ${360 / q}° = 360°`,
    detalle: `En cada esquina se juntan ${q} losetas de ${p} lados. Arrastra para viajar o toca una para dibujar en todas.` };
}

// ── Fractal · sistema de funciones iteradas con condensación ──────────
// Una semejanza transforma (u,v) en (a·u+c·v+x, b·u+d·v+y).
function mapa(r, angulo, x = 0, y = 0, signo = 1) {
  const a = Math.cos(angulo) * r, b = Math.sin(angulo) * r;
  return { a, b, c: -b * signo, d: a * signo, x, y, r, angulo, signo };
}
function componer(m, n) {
  return mapa(m.r * n.r, m.angulo + m.signo * n.angulo,
    m.a * n.x + m.c * n.y + m.x, m.b * n.x + m.d * n.y + m.y, m.signo * n.signo);
}
function distintas(c) {
  const lista = [];
  for (let k = 0; k < c.n; k++) {
    const r = c.escala ** k, a = k * c.angulo * RAD;
    const m = mapa(r, a);
    if (lista.some(v => v.signo === 1 && Math.max(Math.abs(v.a - m.a), Math.abs(v.b - m.b)) < 1e-7)) continue;
    lista.push(m);
    if (c.espejo) lista.push(mapa(r, 2 * RAD * c.eje - a, 0, 0, -1));
  }
  return lista;
}

const N = 240;
const coseno = Float64Array.from({ length: N }, (_, i) => Math.cos(i * TAU / N));
const seno = Float64Array.from({ length: N }, (_, i) => Math.sin(i * TAU / N));

// Función de soporte del contorno, medida cada 1.5°. Incluye trazos libres.
function soporte(semillas) {
  const h = new Float64Array(N).fill(-Infinity);
  for (const s of semillas) {
    const m = mapa(s.tamano, RAD * (s.giro || 0), s.x, s.y);
    for (const [u, v] of s.puntos || FIGURAS[s.figura]?.puntos || []) {
      const x = m.a * u + m.c * v + m.x, y = m.b * u + m.d * v + m.y;
      for (let j = 0; j < N; j++) h[j] = Math.max(h[j], x * coseno[j] + y * seno[j]);
    }
  }
  return Number.isFinite(h[0]) ? h : h.fill(.5);
}

function transferir(h, mapas, union, filas) {
  for (let k = 0; k < mapas.length; k++) {
    const m = mapas[k], fase = -m.signo * m.angulo * N / TAU;
    const entero = Math.floor(fase), f = fase - entero;
    let i = ((entero % N) + N) % N;
    for (let j = 0; j < N; j++) {
      const v = h[i] * (1 - f) + h[i === N - 1 ? 0 : i + 1] * f;
      const valor = m.x * coseno[j] + m.y * seno[j] + m.r * v;
      if (union) union[j] = Math.max(union[j], valor);
      else filas[k * N + j] = valor;
      i += m.signo;
      if (i === N) i = 0;
      if (i < 0) i = N - 1;
    }
  }
}

function mapasDe(base, direccion, s) {
  const distancia = base.radio * (1 / base.mayor - s);
  const centro = mapa(s, direccion - Math.PI / 2,
    distancia * Math.cos(direccion), distancia * Math.sin(direccion));
  return base.copias.map(m => componer(m, centro));
}

// Busca por bisección el mayor tamaño que deja un eje separador entre
// cada par de copias. Se vuelve a calcular solo al editar el patrón.
function mejorRazon(base, direccion) {
  const { mayor, radio, patron, copias } = base;
  const tope = Math.min(.5, 1 / mayor);
  if (copias.length === 1) return tope;
  const filas = new Float64Array(N * copias.length);
  let h = new Float64Array(N), nuevo = new Float64Array(N);
  function caben(s, tolerancia = 1e-6) {
    const mapas = mapasDe(base, direccion, s);
    h.set(patron);
    for (let paso = 0; paso < 8; paso++) {
      nuevo.set(patron);
      transferir(h, mapas, nuevo);
      let cambio = 0;
      for (let j = 0; j < N; j++) cambio = Math.max(cambio, Math.abs(nuevo[j] - h[j]));
      [h, nuevo] = [nuevo, h];
      if (cambio < 1e-5 * radio) break;
    }
    transferir(h, mapas, null, filas);
    for (let i = 0; i < mapas.length; i++) {
      for (let j = i + 1; j < mapas.length; j++) {
        let separado = false;
        for (let k = 0; k < N; k++) {
          const opuesto = k < N / 2 ? k + N / 2 : k - N / 2;
          if (filas[i * N + k] + filas[j * N + opuesto] <= tolerancia * radio) {
            separado = true;
            break;
          }
        }
        if (!separado) return false;
      }
    }
    return true;
  }
  if (caben(tope)) return tope;
  let bajo = 0, alto = tope;
  for (let k = 0; k < 11; k++) {
    const mitad = (bajo + alto) * .5;
    if (caben(mitad)) bajo = mitad;
    else alto = mitad;
  }
  let s = Math.round(bajo * 100) / 100;
  if (s > bajo && !caben(s, .004)) s = Math.floor(bajo * 100) / 100;
  return Math.max(.06, s);
}

let ultimoSistema;
function sistema(S) {
  const firma = clave(S);
  if (ultimoSistema?.firma === firma) return ultimoSistema;
  const c = regla(S), copias = distintas(c), patron = new Float64Array(N).fill(-Infinity);
  transferir(soporte(S.semillas), copias, patron);
  const radio = Math.max(1, ...patron.map(Math.abs));
  const mayor = Math.max(1, ...copias.map(m => m.r));
  const base = { radio, mayor, patron, copias };
  let x = 0, y = 0, peso = 0;
  for (const s of S.semillas) { x += s.x * s.tamano; y += s.y * s.tamano; peso += s.tamano; }
  let dir = Math.hypot(x, y) > .05 * peso ? Math.atan2(y, x) : Math.PI / 2;
  let razon = mejorRazon(base, dir);
  if (c.espejo) {
    const paso = (c.angulo || 180) * RAD, ideal = c.eje * RAD - paso / 4;
    const mejor = ideal + Math.round(2 * (dir - ideal) / paso) * paso / 2;
    if (Math.abs(mejor - dir) > .5 * RAD) {
      const otra = mejorRazon(base, mejor);
      if (otra > razon * 1.12) { dir = mejor; razon = otra; }
    }
  }
  const mapas = mapasDe(base, dir, razon);
  ultimoSistema = { firma, radio, razon, mapas, zoom: elegirZoom(mapas, radio) };
  return ultimoSistema;
}

function elegirZoom(mapas, radio) {
  const directos = mapas.filter(m => m.signo > 0), w = directos[0];
  let mejor = null;
  for (const m of [w, ...directos.map(v => componer(w, v))]) {
    const det = (1 - m.a) * (1 - m.d) - m.c * m.b;
    const x = ((1 - m.d) * m.x + m.c * m.y) / det;
    const y = (m.b * m.x + (1 - m.a) * m.y) / det;
    const margen = Math.round(1000 * (radio - Math.hypot(x, y)));
    if (!mejor || margen > mejor.margen) {
      mejor = { x, y, margen, giro: corto(m.angulo / RAD), aumento: 1 / m.r, mapa: m };
    }
  }
  return mejor;
}

export function zoomFractal(S) {
  const { giro, aumento } = sistema(S).zoom;
  return { giro, aumento };
}

// Los números del fractal para las pizarras (geometria.py · textos_del_fractal).
export function datosDelFractal(S) {
  const sis = sistema(S), c = regla(S), n = sis.mapas.length;
  return { n, razon: sis.razon, escala: c.escala, espejo: c.espejo, copias: c.espejo ? n / 2 : n };
}

// La loseta del cosmos para un patrón de n copias (cosmos.py · mosaico).
export function mosaicoDe(n) {
  const { p, q } = loseta(n);
  return { p, q };
}

// Se estampa el nivel anterior completo, nunca una lista de n^nivel objetos.
// Con 48 mapas y cinco niveles bastan 240 estampas. El patrón principal
// conserva la animación y las capas pequeñas permanecen nítidas y estables.
let niveles = [], edicionNiveles = -1, conjunto;
const luminosidad = [1, .9, .79, .68, .55, .45];
function preparadas(S, t, op, sis, hasta) {
  const lado = limitar(64 * Math.ceil(op.radio / 32), 384, 1024);
  const patron = textura(S, t, sis.radio, lado, 0);
  if (edicionNiveles !== edicion) {
    niveles = [patron];
    conjunto = null;
    edicionNiveles = edicion;
  }
  const mitad = lado * .5, k = mitad / sis.radio;
  while (niveles.length <= hasta) {
    const anterior = niveles[niveles.length - 1], capa = lienzo(lado);
    capa.globalCompositeOperation = 'lighter';
    for (const m of sis.mapas) {
      // La textura tiene las filas hacia abajo. Se invierte Y a la
      // entrada y a la salida de la semejanza, también en las gemelas.
      capa.setTransform(m.a, -m.b, -m.c, m.d, mitad + m.x * k, mitad - m.y * k);
      capa.drawImage(anterior, -mitad, -mitad);
    }
    niveles.push(capa.canvas);
  }
  return niveles;
}

function fractal(ctx, S, t, op) {
  const titulo = op.auto ? 'Sin fin' : 'Fractal';
  if (!S.semillas.length) return { titulo, cuenta: 'Pon una figura', detalle: 'Tu figura se copiará dentro de sí misma.' };
  const sis = sistema(S), n = sis.mapas.length;
  const tope = limitar(op.nivel ?? 3, 0, 5);
  const edad = op.tiempo ?? 6;
  const prog = S.vivo === false ? tope :
    limitar(op.auto ? (edad - .4) / 1.2 : edad / .5, 0, tope);
  const brillo = suave(avance(S, op, .45, 6.5, .6));
  const nivel = Math.max(1, Math.ceil(prog));
  if (prog > 0 && brillo > 0) {
    const capas = preparadas(S, t, op, sis, nivel);
    ctx.save();
    ctx.rotate((S.rotacion || 0) * RAD);
    for (let i = 1; i <= nivel; i++) {
      imagen(ctx, capas[i], sis.radio, brillo * luminosidad[i] * suave(prog - i + 1));
    }
    ctx.restore();
  }
  pintar(ctx, S, t, { radio: op.radio });
  const cantidad = n === 1 ? '1 copia' : `${miles(n ** nivel)} copias`;
  const cuenta = nivel > 1 && n > 1 ? `${n}${'⁰¹²³⁴⁵'[nivel]} = ${cantidad}` : cantidad;
  const acto = n === 1 ? 'Una copia dentro de otra' : `${n} → ${miles(n ** 2)} → ${miles(n ** 3)} copias`;
  const cambio = regla(S).escala === 1 ? `Cada una mide ×${numero(sis.razon)} de la anterior.` :
    'Los tamaños también siguen la escala de tu espiral.';
  return { titulo, cuenta: op.auto ? acto : `Nivel ${nivel} · ${cuenta}`,
    detalle: n === 1 ? 'Tu patrón se copia dentro de sí mismo, cada vez más chico.' :
      `De cada patrón nacen ${n} copias. ${cambio}` };
}

// Viaje al punto fijo de W. Para cada fracción f se funden A y W(A)
// ampliados por W^(-f). Al llegar a 1, W^(-1)W(A) es A otra vez.
function entrarFractal(ctx, S, t, op) {
  const sis = sistema(S), z = sis.zoom, radio = sis.radio;
  const capas = preparadas(S, t, op, sis, 5), lado = capas[0].width;
  if (!conjunto) {
    const todos = lienzo(lado);
    todos.setTransform(lado / 2, 0, 0, -lado / 2, lado / 2, lado / 2);
    capas.forEach((capa, k) => imagen(todos, capa, 1, luminosidad[k]));
    conjunto = todos.canvas;
  }
  const m = suave(avance(S, op, 1, 9, 1.1)), paso = Math.max(0, op.pasos || 0);
  const f = paso % 1, zoom = z.aumento ** f * (1 + m);
  const v = mapa(zoom, -z.giro * f * RAD);
  v.x = z.x * (1 - m) - v.a * z.x - v.c * z.y;
  v.y = z.y * (1 - m) - v.b * z.x - v.d * z.y;
  // Cuando una rama ocupa toda la vista, se abren sus hijas por separado
  // para no agrandar una textura de unos pocos píxeles.
  let presupuesto = 512;
  function rama(w, luz) {
    const tam = radio * w.r;
    if (luz < .004 || presupuesto <= 0 || w.x ** 2 + w.y ** 2 > (tam + 1) ** 2) return;
    presupuesto--;
    const abrir = suave((tam - 1.05) / .75);
    ctx.save();
    ctx.transform(w.a, w.b, w.c, w.d, w.x, w.y);
    if (abrir < 1) imagen(ctx, conjunto, radio, luz * (1 - abrir));
    if (abrir > 0 && tam < 4) imagen(ctx, capas[0], radio, luz * abrir * (1 - suave((tam - 1.8) / 2.2)));
    ctx.restore();
    if (abrir > 0) {
      for (const h of sis.mapas) rama(componer(w, h), luz * abrir * luminosidad[1]);
    }
  }
  ctx.save();
  ctx.rotate((S.rotacion || 0) * RAD);
  rama(v, 1 - f);
  rama(componer(v, z.mapa), f);
  ctx.restore();
  return { titulo: 'Viaje sin fin dentro de tu fractal', cuenta: frasePaso(z.giro, z.aumento),
    detalle: 'Cada paso agranda una copia hasta que vuelve a ocupar el lugar del fractal entero.' };
}

// ── Entrar · el paso inverso de la regla del visitante ────────────────
function frasePaso(giro, aumento) {
  const factor = numero(aumento), aproximado = Math.abs(Number(factor) - aumento) > 1e-8;
  const cambio = aumento < 1 ? 'se achica' : 'crece';
  const vuelta = Math.abs(giro) >= .005 ? `gira ${numero(Math.abs(giro))}° y ` : '';
  return `Cada paso ${vuelta}${cambio} ${aproximado ? '≈ ' : ''}×${factor}`;
}

function protagonistas(semillas) {
  const lejos = semillas.map((s, i) => i).filter(i => Math.hypot(semillas[i].x, semillas[i].y) >= .12);
  const grandes = lejos.filter(i => semillas[i].tamano >= .09);
  const orden = (grandes.length ? grandes : lejos).slice().sort((i, j) =>
    semillas[j].tamano - semillas[i].tamano || j - i);
  const principal = grandes.at(-1) ?? orden[0] ?? semillas.length - 1;
  const tipo = i => semillas[i].puntos || semillas[i].figura;
  const vistos = new Set([tipo(principal)]), nuevas = [principal], otras = [];
  for (const i of orden) {
    if (i === principal) continue;
    (vistos.has(tipo(i)) ? otras : nuevas).push(i);
    vistos.add(tipo(i));
  }
  return new Set(nuevas.concat(otras).slice(0, 6));
}

function entrar(ctx, S, t, op) {
  if (!S.semillas.length) return { titulo: 'Entrar', cuenta: 'Pon una figura', detalle: 'La seguiremos hacia el centro.' };
  if (op.fractal) return entrarFractal(ctx, S, t, op);
  const c = regla(S), propia = Math.abs(c.escala - 1) > 1e-8;
  const e = propia ? c.escala : .8;
  const m = suave(avance(S, op, 1, 9, 1.1)), pasos = limitar(op.pasos || 0, 0, 20);
  const aumento = e ** -pasos, giro = op.cima > 0 ?
    corto(op.cima * c.angulo) * pasos / op.cima : c.angulo * pasos;
  const escala = propia ? e : 1 + (e - 1) * m;
  const alcance = Math.max(.05, ...S.semillas.map(s => Math.hypot(s.x, s.y) + s.tamano));
  const cola = Math.log(Math.max(1, e < 1 ? alcance * op.radio / 4 : 2 / alcance)) / Math.abs(Math.log(e));
  const limite = Math.min(160, Math.floor(3000 / (S.semillas.length * (c.espejo ? 2 : 1))));
  const cantidad = Math.max(c.n, Math.min(limite, Math.ceil(20 + cola) + 1));
  const visibles = c.n + m * (cantidad - c.n);
  const seguir = protagonistas(S.semillas);
  const dibujo = {
    ...S, estelas: false, rotacion: (S.rotacion || 0) - giro,
    codigo: { ...S.codigo, repetir: true, repeticiones: Math.ceil(visibles), rotar: true,
      angulo: c.angulo, escalar: true, escala },
    semillas: S.semillas.map(s => ({ ...s, x: s.x * aumento, y: s.y * aumento, tamano: s.tamano * aumento }))
  };
  function peso({ k, i, espejo, x, y, tamano }) {
    if (tamano * op.radio < .8 || tamano >= 2 || x * x + y * y > (1 + 1.2 * tamano) ** 2) return 0;
    const d = k - pasos, foco = seguir.has(i) && !espejo;
    const velo = .24 * (1 - suave((Math.abs(d) - 4) / 8));
    const eco = foco ? suave((d + .75) / .65) * .42 ** Math.max(0, d) : 0;
    const pulso = Math.exp(-8 * d * d);
    const luz = velo + eco * (.6 + .4 * pulso);
    return suave(visibles - k) * (1 - suave(tamano - 1)) * (1 + (luz - 1) * m);
  }
  if (!m) pintar(ctx, S, t, { radio: op.radio });
  else pintar(ctx, dibujo, t, { radio: op.radio, peso });
  return { titulo: op.auto ? 'Hacia adentro' : c.n === 1 ? 'Tu figura, una dentro de otra' :
    e > 1 ? 'Viaje hacia afuera' : 'Viaje al centro',
    cuenta: frasePaso(c.angulo, 1 / e),
    detalle: propia ? 'Cada copia toma el lugar de la anterior.' :
      'Durante el viaje cada copia mide el 80 % de la anterior.' };
}

export function viaje(ctx, S, t, op) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.clip();
  try {
    if (op.modo === 'cosmos') return cosmos(ctx, S, t, op);
    if (op.modo === 'fractal') return fractal(ctx, S, t, op);
    return entrar(ctx, S, t, op);
  } finally {
    ctx.restore();
  }
}
