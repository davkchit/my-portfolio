const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const mainNav = document.querySelector('.site-header nav');
if (mainNav) {
  const links = Array.from(mainNav.querySelectorAll('a[href^="#"]'));
  const sections = links.map(link => document.querySelector(link.hash));
  let hovered, focused, current, previous;

  function moveLine() {
    const target = hovered || focused || current;
    if (!target?.offsetWidth) {
      delete mainNav.dataset.slide;
      previous = null;
      return;
    }
    const nav = mainNav.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const left = box.left - nav.left;
    mainNav.dataset.slide = previous == null ? 'enter' : left > previous ? 'right' : 'left';
    mainNav.style.setProperty('--line-left', left + 'px');
    mainNav.style.setProperty('--line-right', nav.right - box.right + 'px');
    mainNav.style.setProperty('--line-y', box.bottom - nav.top + 4 + 'px');
    previous = left;
  }

  function trackSection() {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const index = atEnd ? links.length - 1 :
      sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .35);
    if (links[index] === current) return;
    current?.removeAttribute('aria-current');
    current = links[index];
    current?.setAttribute('aria-current', 'location');
    if (!hovered && !focused) moveLine();
  }

  for (const link of links) {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = link;
      moveLine();
    });
  }
  // Keep the line in place while the pointer crosses the gaps between links.
  function leaveLinks() { hovered = null; moveLine(); }
  mainNav.addEventListener('pointerleave', leaveLinks);
  mainNav.querySelector('.palette')?.addEventListener('pointerenter', leaveLinks);
  mainNav.addEventListener('focusin', ({target}) => {
    focused = target.matches('a:focus-visible') ? target : null;
    if (focused) hovered = null;
    moveLine();
  });
  mainNav.addEventListener('focusout', ({relatedTarget}) => {
    if (mainNav.contains(relatedTarget)) return;
    focused = null;
    moveLine();
  });
  addEventListener('scroll', trackSection, {passive:true});
  new ResizeObserver(() => { trackSection(); moveLine(); }).observe(mainNav);
}

const burger = document.querySelector('.burger');
const drawer = document.getElementById('mobile-menu');
if (burger && drawer) {
  const setMenu = open => {
    document.documentElement.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    drawer.setAttribute('aria-hidden', String(!open));
  };
  burger.addEventListener('click', () => setMenu(!document.documentElement.classList.contains('menu-open')));
  drawer.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.querySelector('.signature')?.addEventListener('click', () => setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 641px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
}
const arcTrack = document.querySelector('.hero-arc-track');
if (arcTrack) {
  const cards = Array.from(arcTrack.querySelectorAll('.arc-card'));
  const previews = cards.map(card => {
    const path = (card.getAttribute('href') || '').replace(/^\.?\//, '');
    if (!['klyuch.html', 'kai.html'].includes(path)) return null;
    const video = document.createElement('video');
    video.muted = video.loop = video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    video.dataset.src = './projects/' + path.replace('.html', '-arc.mp4');
    video.onplaying = () => {
      if (video === activePreview) video.classList.add('playing');
    };
    card.querySelector('.arc-frame').append(video);
    return video;
  });
  let activePreview = null;
  function showPreview(next) {
    if (activePreview === next) return;
    if (activePreview) {
      activePreview.pause();
      activePreview.classList.remove('playing');
    }
    activePreview = next;
    if (!next) return;
    if (!next.src) next.src = next.dataset.src;
    next.play().catch(() => next.classList.remove('playing'));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) showPreview(null);
  });
  const total = cards.length;
  let offsetDeg = 11.5;
  let inView = true;
  let lastTs = performance.now();

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) lastTs = performance.now();
  }, { threshold: 0.05 }).observe(arcTrack);

  function renderArc(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const w = arcTrack.clientWidth || innerWidth;
    const isMobile = w <= 720;
    const stepDeg = isMobile ? 35 : 23;
    const spanDeg = total * stepDeg;
    const speedDegPerSec = isMobile ? -1.8 : -2.3;

    if (inView && !arcTrack.matches(":hover, :focus-within") && !reducedMotion.matches) {
      offsetDeg = (offsetDeg + dt * speedDegPerSec + spanDeg) % spanDeg;
    }

    const radius = isMobile ? w * 0.72 : w * 0.83;
    const halfSpan = spanDeg / 2;
    const animate = inView && !document.hidden && !reducedMotion.matches && innerWidth > 820 && !isMobile;
    let best = null, bestScore = -Infinity;

    cards.forEach((card, i) => {
      const deg = ((i * stepDeg + offsetDeg) % spanDeg) - halfSpan;
      const rad = (deg * Math.PI) / 180;
      const x = Math.sin(rad) * radius;
      const y = (1 - Math.cos(rad)) * radius;
      const edgeFade = Math.max(0, 1 - Math.pow(Math.abs(deg) / (halfSpan * 0.92), 4));
      card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${deg.toFixed(2)}deg)`;
      const depth = Math.min(1, Math.max(0, (Math.abs(x) - w * .08) / (w * .26)));
      const distance = Math.abs(x) / w;
      if (animate && previews[i] && distance > .17 && distance < .47) {
        const score = -Math.abs(distance - .32) + (previews[i] === activePreview ? .055 : 0);
        if (score > bestScore) {
          best = previews[i];
          bestScore = score;
        }
      }
      const centerVis = Math.pow(depth, 1.35);
      card.style.opacity = (edgeFade * (.04 + .96 * centerVis)).toFixed(3);
      card.style.filter = 'blur(' + ((1-centerVis)*1.8).toFixed(1) + 'px) brightness(' + (.66 + centerVis*.29) + ')';
    });

    showPreview(best);
    if (!reducedMotion.matches) requestAnimationFrame(renderArc);
  }

  requestAnimationFrame(renderArc);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) showPreview(null);
    else requestAnimationFrame(renderArc);
  });
  addEventListener('resize', () => { if (reducedMotion.matches) renderArc(performance.now()); });
}


const revealTargets = [...document.querySelectorAll('[data-in]')];
const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entry.target.classList.add('seen');
    reveal.unobserve(entry.target);
  }
},{rootMargin:'140px 0px 140px 0px',threshold:0.01});
revealTargets.forEach(el=>reveal.observe(el));

function revealVisibleOrHash() {
  const hashTarget = location.hash && location.hash !== '#top' ? document.querySelector(location.hash) : null;
  const cutoff = hashTarget ? hashTarget.getBoundingClientRect().bottom + innerHeight * 0.5 : innerHeight + 140;
  for (const el of revealTargets) {
    if (el.classList.contains('seen')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= cutoff || (hashTarget && hashTarget.contains(el))) {
      el.classList.add('seen');
      reveal.unobserve(el);
    }
  }
}
if (location.hash) {
  revealVisibleOrHash();
  requestAnimationFrame(revealVisibleOrHash);
}
addEventListener('hashchange', () => {
  revealVisibleOrHash();
  requestAnimationFrame(revealVisibleOrHash);
});

const watch=new IntersectionObserver(entries=>{
  for(const {target:reel,isIntersecting} of entries){
    if(isIntersecting && !reducedMotion.matches) {
      if (reel.paused) reel.play().catch(error=>{
        if(error.name!=='AbortError') reel.controls=true;
      });
    }
    else if (!reel.paused) reel.pause();
  }
},{rootMargin:'100px 0px 100px 0px'});
document.querySelectorAll('#lab .screen video').forEach(reel=>watch.observe(reel));

const choices = [...document.querySelectorAll('.choices button')];
const samples = choices.map(btn => document.getElementById(btn.getAttribute('aria-controls')));
const demos = document.querySelectorAll('.samples video');
let visible = false;
function syncDemo() {
  for (const demo of demos) {
    if (visible && !demo.closest('[hidden]') && !reducedMotion.matches) {
      if (demo.paused) demo.play().catch(() => {});
    } else if (!demo.paused) demo.pause();
  }
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncDemo();
},{rootMargin:'120px 0px 120px 0px'}).observe(document.querySelector('.samples'));
reducedMotion.addEventListener('change', syncDemo);
let activeChoice = 0;
let hoverTimer = null;
function choose(index) {
  if (index === activeChoice) return;
  activeChoice = index;
  choices.forEach((button,i) => {
    button.setAttribute('aria-selected', String(index === i));
    button.tabIndex = index === i ? 0 : -1;
    samples[i].hidden = index !== i;
  });
  syncDemo();
}
choices.forEach((button,i) => {
  button.onclick = () => { clearTimeout(hoverTimer); choose(i); };
  button.onpointerenter = event => {
    if (event.pointerType === 'mouse' && !document.querySelector('.choices :focus-visible')) {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => choose(i), 55);
    }
  };
  button.onpointerleave = () => clearTimeout(hoverTimer);
  button.onkeydown = event => {
    const n = choices.length;
    const dest = {ArrowUp:(i+n-1)%n, ArrowDown:(i+1)%n, Home:0, End:n-1}[event.key];
    if (dest === undefined) return;
    event.preventDefault();
    clearTimeout(hoverTimer);
    choose(dest);
    choices[dest].focus();
  };
});
