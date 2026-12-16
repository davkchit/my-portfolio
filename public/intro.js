(() => {
  const root = document.documentElement;
  const curtain = document.querySelector('.curtain');
  const label = curtain.firstElementChild;
  const header = () => root.classList.toggle('scrolled', scrollY > 24);
  header();
  addEventListener('scroll', header, {passive:true});
  if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  const words = ['Hello','Привет','გამარჯობა','Bonjour','Hola','こんにちは','Ciao','Hallo','Hello'];
  root.classList.add('intro');
  const start = performance.now();
  function frame(now) {
    const t = now - start;
    if (t >= 2440 || scrollY > 20 || location.hash) {
      root.classList.remove('intro');
      if (!location.hash && scrollY <= 20) {
        root.classList.add('opening');
        setTimeout(() => root.classList.remove('opening'), 2200);
      }
      return;
    }
    const index = Math.max(0, Math.floor((t - 1000)/150)+1);
    const word = words[Math.min(index, words.length - 1)];
    if (label.textContent !== word) label.textContent = word;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
