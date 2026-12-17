(() => {
  const root = document.documentElement;
  const curtain = document.querySelector('.curtain');
  const label = curtain.firstElementChild;
  const header = () => root.classList.toggle('scrolled', scrollY > 24);
  header();
  addEventListener('scroll', header, {passive:true});
  let seen = false;
  try { seen = sessionStorage.getItem('dk-intro-seen') === '1'; } catch {}
  if (seen || location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  try { sessionStorage.setItem('dk-intro-seen', '1'); } catch {}
  const words = ['Hello','Привет','გამარჯობა','Bonjour','Hola','こんにちは','Ciao','Hallo','Hello'];
  root.classList.add('intro');
  let skipped = false;
  const skip = () => { skipped = true; };
  curtain.addEventListener('click', skip, {once:true});
  addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') skip();
  }, {once:true});
  const start = performance.now();
  function frame(now) {
    const t = now - start;
    if (skipped || t >= 1950 || scrollY > 20 || location.hash) {
      root.classList.remove('intro');
      if (!location.hash && scrollY <= 20) {
        root.classList.add('opening');
        setTimeout(() => root.classList.remove('opening'), 2200);
      }
      return;
    }
    const index = Math.max(0, Math.floor((t - 680)/140)+1);
    const word = words[Math.min(index, words.length - 1)];
    if (label.textContent !== word) label.textContent = word;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
