'use strict';
// El tamaño de la ventana, como lo maneja Python (Interfaz.disponer): el diseño es para 1280 × 800 y crece o se achica
// entero con la ventana. En una computadora, si la ventana es más chica que eso, la página se dibuja en una ventana
// «virtual» de al menos 1280 × 800 y se achica completa para que quepa: se ve igual que Python, solo más chica.
// En un teléfono o una tableta (dedo como puntero principal) se queda el acomodo en columna, porque Python no tiene
// pantalla para eso y achicar todo lo dejaría ilegible.
(() => {
  const raiz = document.documentElement;
  const computadora = matchMedia('(hover:hover) and (pointer:fine)');
  const VARIABLES = ['--vw', '--vh', '--svh', '--k', '--ancho', '--alto', '--x0', '--y0'];
  function medir() {
    const w = innerWidth, h = innerHeight;
    const achicar = computadora.matches && (w < 1000 || h < 625);
    const k = achicar ? Math.min(w / 1280, h / 800) : 1;
    // (una ventana alta y angosta no estira los paneles: el diseño llega hasta 1280 × 960 y queda centrado)
    const vw = w / k, vh = achicar ? Math.min(h / k, 960) : h;
    raiz.classList.toggle('escalada', achicar);
    const s = raiz.style;
    if (achicar) {
      const ancho = Math.min(vw, 2200);
      s.setProperty('--vw', vw / 100 + 'px');
      s.setProperty('--vh', vh / 100 + 'px');
      s.setProperty('--svh', vh / 100 + 'px');
      s.setProperty('--k', String(k));
      s.setProperty('--ancho', ancho + 'px');
      s.setProperty('--alto', vh + 'px');
      s.setProperty('--x0', (w - ancho * k) / 2 + 'px');
      s.setProperty('--y0', (h - vh * k) / 2 + 'px');
    } else {
      for (const nombre of VARIABLES) s.removeProperty(nombre);
    }
    // Las mismas medidas que antes eran consultas de CSS («@media (max-width:960px)», etc.), ahora sobre la ventana virtual.
    const clases = { w1190: vw <= 1190, w960: vw <= 960, w900: vw <= 900, w660: vw <= 660, w560: vw <= 560, w385: vw <= 385, h705: vh <= 705 };
    for (const nombre in clases) raiz.classList.toggle(nombre, clases[nombre]);
    window.vista = { w: vw, h: vh, k };
  }
  medir();
  addEventListener('resize', medir);
  if (computadora.addEventListener) computadora.addEventListener('change', medir);
})();
