(() => {
  'use strict';
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'}).catch(error => console.warn('PWA:', error));
    }, {once:true});
  }
  let deferredPrompt = null;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Instalar app';
  button.setAttribute('aria-label', 'Instalar Laboratorio de códigos geométricos');
  button.hidden = true;
  Object.assign(button.style, {
    position:'fixed', bottom:'max(12px, env(safe-area-inset-bottom))',
    right:'max(12px, env(safe-area-inset-right))', zIndex:'1000',
    padding:'10px 16px', borderRadius:'14px', color:'#fff',
    background:'#241944', border:'1px solid #a993f4', font:'inherit', cursor:'pointer'
  });
  document.body.append(button);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    button.hidden = false;
  });
  button.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
    deferredPrompt = null;
    button.hidden = true;
    try { await prompt.prompt(); } catch (error) { console.warn('Instalación:', error); }
  });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; button.hidden = true; });
})();
