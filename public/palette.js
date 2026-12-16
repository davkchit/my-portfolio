const pageRoot=document.documentElement;
try { if(localStorage.getItem('david-theme')==='dark') pageRoot.dataset.theme='dark'; } catch {}
addEventListener('DOMContentLoaded',()=>{
  const btn=document.querySelector('.palette');
  function sync(){
    const dark=pageRoot.dataset.theme==='dark';
    btn.setAttribute('aria-pressed',String(dark));
    btn.title=dark?'Use light theme':'Use dark theme';
  }
  sync();
  btn.onclick=()=>{
    const apply=()=>{
      const theme=pageRoot.dataset.theme==='dark'?'light':'dark';
      pageRoot.dataset.theme=theme;
      try{localStorage.setItem('david-theme',theme)}catch{}
      sync();
    };
    if(!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches)return apply();
    const r=btn.getBoundingClientRect();
    const point=(r.left+r.width/2)+'px '+(r.top+r.height/2)+'px';
    document.startViewTransition(apply).ready.then(()=>{
      pageRoot.animate({clipPath:['circle(0 at '+point+')','circle(150vmax at '+point+')']},
        {duration:620,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'});
    }).catch(()=>{});
  };
  addEventListener('pageshow',sync);
});
