(() => {
  'use strict';

  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('primaryNav');
  const year = document.getElementById('year');
  const profilePhoto = document.getElementById('profilePhoto');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const splash = document.getElementById('splash');
  const dismiss = () => {
    document.documentElement.classList.remove('opening');
    splash.remove();
    window.removeEventListener('keydown',dismiss);
    window.removeEventListener('pointerdown',dismiss);
    window.removeEventListener('scroll',dismiss);
    reduced.removeEventListener('change',dismiss);
  };
  if (document.documentElement.classList.contains('opening')) {
    splash.addEventListener('animationend', e => {
      if (e.animationName === 'unveil') dismiss();
    });
    window.addEventListener('keydown',dismiss);
    window.addEventListener('pointerdown',dismiss);
    window.addEventListener('scroll',dismiss,{passive:true});
    reduced.addEventListener('change',dismiss);
    setTimeout(dismiss,1600);
  } else dismiss();

  if (year) year.textContent = String(new Date().getFullYear());

  const closeMenu = () => {
    if (!menuToggle || !nav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    nav.classList.remove('open');
  };

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = menuToggle.getAttribute('aria-expanded') !== 'true';
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('open', open);
      if (open) positionDot();
      if (open) nav.querySelector('a')?.focus({preventScroll:true});
    });

    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('focusin', (event) => {
      if (!nav.contains(event.target) && event.target !== menuToggle) closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 760) closeMenu();
    }, { passive: true });
  }

  // Animate on first entry only. All content stays readable without JS or observer support.
  const progressBar = document.querySelector('.reading-line');
  if ('IntersectionObserver' in window && Element.prototype.animate) {
    const activeAnimations = new Map();
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        observer.unobserve(element);
        if (reduced.matches || element.contains(document.activeElement)) continue;
        const distance = element.matches('h2,.heading') ? 16 : 26;
        const animation = element.animate([
          {opacity:0, transform:'translateY(' + distance + 'px)'},
          {opacity:1, transform:'translateY(0)'}
        ], {
          duration:640, delay:Math.min(order++,3)*75,
          easing:'cubic-bezier(.18,.76,.24,1)', fill:'backwards'
        });
        activeAnimations.set(element, animation);
        animation.onfinish = animation.oncancel = () => activeAnimations.delete(element);
      }
    }, {rootMargin:'0px 0px -3% 0px'});
    document.querySelectorAll([
      '.intro > *', '.heading', '.project', '.portrait', '.story > *',
      '#toolkit', '.experience h2', '.experience li', 'footer .wrap > *'
    ].join(',')).forEach(item => observer.observe(item));
    document.addEventListener('focusin', e => {
      for (const [element, animation] of activeAnimations) {
        if (element.contains(e.target)) animation.cancel();
      }
    });
    reduced.addEventListener('change', () => {
      if (reduced.matches) activeAnimations.forEach(animation => animation.cancel());
    });
  }

  // Use the viewport height for the reading line, including on wide screens.
  const sections = [...document.querySelectorAll('.primary-nav a[href^="#"]')]
    .map(link => ({ link, target: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.target);
  let currentLink;
  let scrollQueued = false;

  // Layout coordinates stay stable while the magnetic hover moves a link.
  function positionDot(animate = false) {
    nav.classList.toggle('gliding', animate);
    nav.classList.toggle('has-section', !!currentLink);
    if (!currentLink || !nav.offsetWidth) return;
    nav.style.setProperty('--dot-x', (currentLink.offsetLeft + currentLink.offsetWidth / 2) + 'px');
    nav.style.setProperty('--dot-y', (currentLink.offsetTop + currentLink.offsetHeight / 2) + 'px');
  }
  if ('ResizeObserver' in window) {
    const align = new ResizeObserver(() => positionDot());
    align.observe(nav);
    sections.forEach(({link}) => align.observe(link));
  } else {
    window.addEventListener('resize', () => positionDot());
  }

  const updateProgress = () => {
    scrollQueued = false;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;


    const ratio = scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0;
    progressBar.style.transform = 'scaleX(' + ratio + ')';
    // Reserve a reading interval for Experience even on tall screens where
    // the footer becomes visible before its heading reaches the reading line.
    const line = Math.max(nav.closest('header').offsetHeight + 1, window.innerHeight * .38);
    const reserve = Math.min(240, window.innerHeight * .28);
    let active = null;
    sections.forEach(({link,target},i) => {
      const top = window.scrollY + target.getBoundingClientRect().top;
      const remaining = sections.length - i - 1;
      const start = Math.min(top - line, scrollable - remaining * reserve);
      if (scrollable > 0 && window.scrollY >= start - 1) active = link;
    });
    if (active === currentLink) return;
    const animate = !!currentLink && !!active;
    currentLink = active;
    positionDot(animate);
    for (const { link } of sections) {
      link.classList.toggle('active', link === active);
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  const scheduleUpdate = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateProgress);
  };
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(document.body);
  updateProgress();

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const label = btn.textContent;
    let resetTimer;
    let copying = false;
    btn.setAttribute('aria-live', 'polite');

    btn.addEventListener('click', async () => {
      if (copying) return;
      copying = true;
      window.clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'Copied';
      } catch {
        // Let visitors copy manually without launching an email client.
        window.prompt('Copy this email address:', btn.dataset.copy);
        btn.textContent = label;
      } finally {
        copying = false;
        resetTimer = window.setTimeout(() => {
          btn.textContent = label;
        }, 2000);
      }
    });
  });

  // Native dialogs handle keyboard focus, Escape and return focus.
  document.querySelectorAll('[data-details]').forEach((link) => {
    const dialog = document.getElementById(link.dataset.details);
    if (!dialog?.showModal) return;
    link.setAttribute('aria-label', 'Case study for ' + dialog.querySelector('h3').textContent);
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      dialog.scrollTop = 0;
    });
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  });

  // Show the initials if the portrait cannot load.
  const showPhotoFallback = () => {
    if (profilePhoto) profilePhoto.style.display = 'none';
  };
  if (profilePhoto) {
    profilePhoto.addEventListener('error', showPhotoFallback, { once: true });
    if (profilePhoto.complete && profilePhoto.naturalWidth === 0) showPhotoFallback();
  }
})();


// The theme is resolved in the head before paint. Follow the OS until a choice is saved.
(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('#themeToggle');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let preference, timeout;
  try { preference = localStorage.getItem('yn-theme'); } catch {}
  function apply(animate = true) {
    const dark = preference === 'dark' || (preference !== 'light' && system.matches);
    if (animate && !reduced.matches) {
      root.classList.add('theme-changing');
      clearTimeout(timeout);
      timeout = setTimeout(() => root.classList.remove('theme-changing'), 300);
    }
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101113' : '#f8f8f5';
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    root.dispatchEvent(new Event('themechange'));
  }
  apply(false);
  toggle.hidden = false;
  toggle.onclick = () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('yn-theme', preference); } catch {}
    apply();
  };
  system.addEventListener('change', () => apply());
  window.addEventListener('storage', e => {
    if (e.key === 'yn-theme' || e.key === null) {
      preference = e.newValue;
      apply();
    }
  });
})();

// Orthographic assembly. Each board is drawn in its own local XY plane.
// World Z projects vertically. Layers stay ordered over the allowed elevation range.
(() => {
  const root = document.documentElement;
  const chip = document.querySelector('#core');
  const canvas = chip.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const hint = document.querySelector('#coreHelp');
  const tools = hint.parentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx || !ctx.roundRect) {
    const fallback = new Image();
    fallback.src = 'yn-core.png';
    fallback.alt = 'YN chip';
    chip.replaceWith(fallback);
    return;
  }
  const start = Math.PI / 4;
  let yaw = start, pitch = .5, gap = 0, angle = start, elevation = .5, split = 0;
  let dx = 0, dy = 0, drag, moved = false, frame = 0, last = 0;
  let c, s, tilt, vertical;
  const limit = (n,min,max) => Math.max(min,Math.min(max,n));
  const gradient = (x,y,X,Y,colors) => {
    const g = ctx.createLinearGradient(x,y,X,Y);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function disc(x,y,r,fill) {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle = fill; ctx.fill();
  }
  function plane(y,draw) {
    ctx.save();
    ctx.transform(c,s*tilt,-s,c*tilt,300,y);
    draw();
    ctx.restore();
  }
  function square(r,corner,fill,edge) {
    ctx.beginPath(); ctx.roundRect(-r,-r,r*2,r*2,corner);
    ctx.fillStyle = fill; ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
  function glow(y,rx,ry,color) {
    ctx.save(); ctx.translate(300,y); ctx.scale(rx,ry);
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color); g.addColorStop(1,'transparent');
    disc(0,0,1,g); ctx.restore();
  }
  // Sample each curved corner and stretch the visible perimeter down to form the walls.
  function casing(y,r,radius,height,colors,ribs=false) {
    const w = (r-radius)*(Math.abs(c)+Math.abs(s))+radius;
    const metal = gradient(300-w,y,300+w,y,colors);
    const pts = [];
    for (let side=0;side<4;side++) {
      const a = side*Math.PI/2;
      const u = (r-radius)*(side===0 || side===3 ? 1 : -1);
      const v = (r-radius)*(side<2 ? 1 : -1);
      for (let j=0;j<=12;j++) {
        const x = u+radius*Math.cos(a+j*Math.PI/24);
        const z = v+radius*Math.sin(a+j*Math.PI/24);
        pts.push([300+c*x-s*z,y+tilt*(s*x+c*z)]);
      }
    }
    ctx.beginPath();
    for(let i=0;i<pts.length;i++){
      const [x1,y1]=pts[i], [x2,y2]=pts[(i+1)%pts.length];
      if(x1<=x2) continue;
      ctx.moveTo(x1,y1-.6); ctx.lineTo(x2,y2-.6);
      ctx.lineTo(x2,y2+height); ctx.lineTo(x1,y1+height); ctx.closePath();
    }
    ctx.fillStyle=metal; ctx.fill();
    if(!ribs) return;
    for(let i=0;i<4;i++) {
      const a=yaw+i*Math.PI/2, f=Math.cos(a);
      if(f<=0) continue;
      const t=Math.sin(a);
      for(let x=-r+radius+7;x<r-radius-4;x+=7.5){
        const px=300+x*f-r*t, py=y+(x*t+r*f)*tilt;
        ctx.fillStyle='#060609';ctx.fillRect(px,py+3,4*f,height-3);
        ctx.fillStyle='#ffffff42';ctx.fillRect(px,py+3,1.1*f,height-4);
      }
    }
  }
  // Static artwork is rasterized once on a high-resolution texture for each physical face.
  function texture(draw) {
    const img=document.createElement('canvas'); img.width=img.height=1024;
    const g=img.getContext('2d'); g.translate(512,512);g.scale(3,3);
    draw(g);
    return () => ctx.drawImage(img,-512/3,-512/3,1024/3,1024/3);
  }
  function routes(g,hot){
    for(let i=0;i<4;i++){
      g.rotate(Math.PI/2);
      for(let j=-8;j<=8;j++){
        const x=j*15, d=j%3*4;
        g.lineWidth=hot?1.65:1;
        g.strokeStyle=hot?'#ffb348':'#b68a55';
        g.beginPath();g.moveTo(x,146);g.lineTo(x,118+d);
        g.lineTo(x*.72,118+d-Math.abs(x*.28));g.lineTo(x*.72,55);
        g.stroke();
        g.fillStyle=hot?'#ffd789':'#efc582';
        g.beginPath();g.arc(x,146,2.6,0,Math.PI*2);g.fill();
        if(!hot && j%2===0){
          g.fillStyle='#08080a';g.fillRect(x-9,122,19,12);
          g.fillStyle='#c2b8ac';g.fillRect(x-8,122,16,9);
          g.fillStyle='#4c4947';g.fillRect(x-5,122,10,9);
        }
      }
    }
  }
  const baseArt=texture(g=>routes(g,false));
  const circuitArt=texture(g=>{
    routes(g,true);
    for(let j=0;j<5;j++){
      const r=52-j*6;g.strokeStyle='#ffd391';g.strokeRect(-r,-r,r*2,r*2);
    }
  });
  const coverArt=texture(g=>{
    let seed=372;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<72000;i++){
      g.fillStyle=i%2?'#ffffff0d':'#00000024';
      g.fillRect(random()*300-150,random()*300-150,.61,.72);
    }
    g.rotate(-start);
    g.scale(1,1.36);
    g.font='900 98px Arial, sans-serif';g.textAlign='center';
    g.fillStyle='#f8f8f5';g.fillText('YN',-11,34);
    g.fillStyle='#ff6019';g.fillRect(65,16,18,18);
  });
  const steel=['#444449','#f9f8f4','#868581','#dedddb','#686865','#faf8ef','#88898b'];
  const graphite=['#101012','#434345','#171719','#0d0d10','#36363a','#111114','#343437'];
  function draw(){
    const dark=root.dataset.theme==='dark';
    const scale=canvas.width/600;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,600,600);
    // Keep the pin tips above the controls even at the steepest viewing angle.
    const zoom=1-gap*.061-Math.max(0,pitch-.5)*.19;
    ctx.translate(300,290-12*gap);
    ctx.scale(zoom,zoom);
    ctx.translate(-300,-290);
    c=Math.cos(yaw);s=Math.sin(yaw);tilt=pitch;vertical=Math.sqrt(1-tilt*tilt);
    const top=291-(133+45*gap)*vertical, mid=304, base=293+(106+42*gap)*vertical;
    glow(base+95,222,66,dark?'#000':'#17121a62');
    glow(mid,310,245,dark?'#ff521164':'#ff813530');
    const gold=gradient(0,base-80,0,base+160,['#785538','#e5cf9c','#674322','#ecc781']);

    for(let i=0;i<4;i++){
      const a=yaw+i*Math.PI/2, f=Math.cos(a), t=Math.sin(a);
      for(let x=-142;x<=142;x+=12){
        const X=300+f*x-150*t,Y=base+(t*x+150*f)*tilt;
        ctx.fillStyle=gold;ctx.fillRect(X-2.7,Y,5.4,49*vertical);
        ctx.fillStyle='#ffe4b4';ctx.fillRect(X-1.8,Y,1.5,49*vertical);
      }
    }
    casing(base,165,15,14*vertical,graphite);
    plane(base,()=>{
      square(165,15,gradient(-152,-152,163,163,['#212329','#484443','#201e20']),'#a6a49c');
      baseArt();
      for(const x of [-144,144])for(const y of [-144,144]){
        disc(x,y,10,'#e8c48e');disc(x,y,6.5,'#181517');
      }
    });
    glow(mid+54,239,113,'#ff4a00b0');
    casing(mid,160,16,22*vertical,['#ffb120','#ff4300','#a82400','#ff6500','#ff3000','#e43403','#ffaf1d']);
    plane(mid,()=>{
      square(160,16,gradient(-160,-160,160,160,['#ff9326','#df3404','#9d1d00','#ff5307']),'#ffca67');
      circuitArt();
      square(156,13,'transparent','#ff7910');
    });
    glow(top+89,216,85,'#180803c0');
    casing(top+5,157,20,63*vertical,graphite,true);
    casing(top,157,20,6,steel);
    plane(top,()=>{
      square(157,20,gradient(-155,-155,155,155,['#49494d','#2e2e32','#1b1b1e']),'#acacaf');
      coverArt();
      for(const x of [-134,134])for(const y of [-134,134]){
        disc(x,y,12,'#858586');disc(x,y,10,'#101012');disc(x,y,6,'#555558');
        ctx.fillStyle='#141416';ctx.fillRect(x-5,y-1.5,10,3);ctx.fillRect(x-1.5,y-5,3,10);
      }
    });
  }


  // One revolution every 48 seconds. Only request continuous frames while in view.
  const spin = document.querySelector('#spinCore');
  let visible = true, paused = false, resumeAt = 0, resumeTimer;
  function holdRotation() {
    resumeAt = performance.now() + 2400;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(schedule, 2450);
  }
  function visibilityChanged() {
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    } else schedule();
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibilityChanged();
    });
    observer.observe(chip);
  }
  spin.onclick = () => {
    paused = !paused;
    spin.title = paused ? 'Resume rotation' : 'Pause rotation';
    spin.setAttribute('aria-label', spin.title);
    spin.classList.toggle('paused', paused);
    resumeAt = 0;
    if (paused) angle = yaw - dx;
    schedule();
  };
  function tick(now){
    // Idle rotation needs fewer redraws than a drag or layer transition.
    if (last && !drag && !paused && now >= resumeAt && Math.abs(split-gap)<.001 &&
        Math.abs(dx)+Math.abs(dy)<.001 && now-last<30 && !motion.matches) {
      frame=requestAnimationFrame(tick);
      return;
    }
    const dt = last ? Math.min(50,now-last) : 16;
    last=now;
    const rotating = !motion.matches && !paused && !drag && now >= resumeAt;
    if (rotating) angle += 2 * Math.PI * dt / 48000;
    const k = motion.matches ? 1 : 1-Math.exp(-dt/(drag ? 43 : 110));
    const a = angle+dx, b = limit(elevation+dy,.33,.64);
    yaw += (a-yaw)*k;
    pitch += (b-pitch)*k;
    gap += (split-gap)*k;
    frame=0;
    if(rotating || Math.abs(a-yaw)+Math.abs(b-pitch)+Math.abs(split-gap)>.001){
      frame=requestAnimationFrame(tick);
    } else {
      yaw=a; pitch=b; gap=split; last=0;
    }
    draw();
  }
  function schedule(){
    if(!frame && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function resize(){
    const size = Math.min(1440,Math.ceil(chip.clientWidth*Math.min(window.devicePixelRatio,2)));
    if(size && size!==canvas.width) canvas.width=canvas.height=size;
    schedule();
  }
  function expand(value){
    holdRotation();
    split=value;
    chip.setAttribute('aria-pressed',String(Boolean(value)));
    hint.textContent='Drag to rotate · Tap to '+(split?'collapse':'expand');
    schedule();
  }
  function reset(){
    angle=start+Math.round((yaw-start)/(2*Math.PI))*2*Math.PI;
    elevation=.5;
    dx=dy=0;
    expand(0);
  }
  chip.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    holdRotation();
    chip.setPointerCapture(e.pointerId);
    moved=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:pitch};
    angle=yaw;elevation=pitch;dx=dy=0;
  });
  chip.addEventListener('pointermove',e=>{
    if(!e.isPrimary) return;
    if(drag && e.pointerId===drag.id){
      const x=e.clientX-drag.x,y=e.clientY-drag.y;
      if(!moved && Math.hypot(x,y)<5) return;
      moved=true;
      angle=drag.a+x*5/chip.clientWidth;
      elevation=limit(drag.b-y/chip.clientHeight,.33,.64);
    } else if(!drag && e.pointerType==='mouse' && !motion.matches){
      holdRotation();
      const box=chip.getBoundingClientRect();
      dx=((e.clientX-box.left)/box.width-.5)*.38;
      dy=((e.clientY-box.top)/box.height-.5)*-.16;
    }
    schedule();
  });
  chip.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){drag=null;holdRotation();}
  });
  chip.addEventListener('pointercancel',()=>{drag=null;dx=dy=0;schedule()});
  chip.addEventListener('pointerleave',()=>{dx=dy=0;schedule()});
  chip.onclick=e=>{
    if(moved && e.detail>0) return;
    expand(1-split);
  };
  chip.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','Escape'].includes(e.key)) return;
    e.preventDefault();
    holdRotation();
    dx=dy=0;
    if(e.key==='ArrowLeft') angle-=Math.PI/8;
    if(e.key==='ArrowRight') angle+=Math.PI/8;
    if(e.key==='ArrowUp') elevation=limit(elevation+.06,.33,.64);
    if(e.key==='ArrowDown') elevation=limit(elevation-.06,.33,.64);
    if(e.key==='Home'||e.key==='Escape') reset();
    schedule();
  };
  document.querySelector('#resetCore').onclick=reset;
  root.addEventListener('themechange',schedule);
  motion.addEventListener('change',()=>{dx=dy=0;schedule()});
  tools.hidden=chip.hidden=false;
  chip.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Home');
  chip.title='Arrow keys to rotate, Enter to expand or collapse, Home to reset';
  if(!motion.matches){yaw=start-.20;gap=.48}
  if('ResizeObserver' in window) new ResizeObserver(resize).observe(chip);
  else window.addEventListener('resize',resize);
  resize();
})();

// Keep the hit area stationary while tilting the card inside it.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(any-hover: hover)');
  const cards = [...document.querySelectorAll('.project')];
  let target = null, tiltFrame = 0, px, py;
  function release() {
    target?.classList.remove('tilting');
    target = null;
    cancelAnimationFrame(tiltFrame);
    tiltFrame = 0;
  }
  function tilt() {
    tiltFrame = 0;
    if (!target) return;
    const box = target.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (px-box.left)/box.width));
    const y = Math.min(1, Math.max(0, (py-box.top)/box.height));
    target.style.setProperty('--tilt-x', (0.5-y)*7 + 'deg');
    target.style.setProperty('--tilt-y', (x-0.5)*10 + 'deg');
    target.style.setProperty('--shine-x', x*100 + '%');
    target.style.setProperty('--shine-y', Math.min(100,y*155) + '%');
    target.classList.add('tilting');
  }
  for (const card of cards) {
    card.addEventListener('pointermove', e => {
      if (reduced.matches || !hover.matches || e.pointerType === 'touch' ||
          e.target.closest('dialog') || document.querySelector('dialog[open]')) return;
      if (target !== card) release();
      target = card;
      px = e.clientX;
      py = e.clientY;
      if (!tiltFrame) tiltFrame = requestAnimationFrame(tilt);
    });
    for (const event of ['pointerleave','pointercancel','focusin','click']) {
      card.addEventListener(event, release);
    }
  }
  window.addEventListener('blur',release);
  window.addEventListener('scroll',release,{passive:true});
  reduced.addEventListener('change',release);
  hover.addEventListener('change',release);

  // A sparse particle field behind the page. Drift settles when interaction stops.
  const canvas = document.querySelector('#particles');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let width, height, dots, frame=0, last=0, until=0, clock=0;
  let pointer=null;
  function schedule() {
    if (!frame && !document.hidden && !reduced.matches) frame=requestAnimationFrame(paint);
  }
  function wake() {
    until=performance.now()+3500;
    schedule();
  }
  function resize() {
    const dpr=Math.min(devicePixelRatio || 1,1.5);
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(105,Math.ceil(width*height/12500));
    dots=Array.from({length:count},()=>({
      x:Math.random()*width,y:Math.random()*height,phase:Math.random()*Math.PI*2,
      radius:.8+Math.random()*.95,ox:0,oy:0
    }));
    wake();
  }
  function paint(now) {
    frame=0;
    if (document.hidden || reduced.matches) return;
    if (last && now-last<30) return schedule();
    const dt=last?Math.min(now-last,60):32;
    last=now;
    clock+=dt*.00048;
    const dark=document.documentElement.dataset.theme==='dark';
    const neutral=dark?'#c3c9d7':'#52585f';
    const accent=dark?'#ff9064':'#f05b22';
    const k=1-Math.exp(-dt/140);
    ctx.clearRect(0,0,width,height);
    for (const [i,dot] of dots.entries()) {
      const x=dot.x+Math.cos(clock+dot.phase)*11;
      const y=dot.y+Math.sin(clock*.77+dot.phase)*13;
      const dx=pointer?x-pointer.x:0, dy=pointer?y-pointer.y:0;
      const distance=Math.hypot(dx,dy);
      const force=pointer?Math.max(0,1-distance/185):0;
      const push=force*force*54/Math.max(1,distance);
      dot.ox+=(dx*push-dot.ox)*k;
      dot.oy+=(dy*push-dot.oy)*k;
      dot.px=x+dot.ox;
      dot.py=y+dot.oy;
      ctx.fillStyle=i%4===0 || force>.25 ? accent : neutral;
      ctx.globalAlpha=(i%4===0 ? .41 : .23)+force*.39;
      ctx.beginPath();
      ctx.arc(dot.px,dot.py,dot.radius+force,0,Math.PI*2);
      ctx.fill();
      if (!force) continue;
      ctx.strokeStyle=accent;
      ctx.lineWidth=.85;
      for(let j=0;j<i;j++){
        const other=dots[j];
        const gap=Math.hypot(dot.px-other.px,dot.py-other.py);
        if (gap>=125) continue;
        ctx.globalAlpha=force*(1-gap/125)*.48;
        ctx.beginPath();ctx.moveTo(dot.px,dot.py);ctx.lineTo(other.px,other.py);ctx.stroke();
      }
    }
    if (now<until) schedule();
    else last=0;
  }
  function interact(e) {
    if (reduced.matches) return;
    pointer={x:e.clientX,y:e.clientY};
    wake();
  }
  function clear() {pointer=null;wake()}
  window.addEventListener('pointermove',interact,{passive:true});
  window.addEventListener('pointerdown',interact,{passive:true});
  window.addEventListener('pointerup',e=>{if(e.pointerType==='touch') clear()});
  window.addEventListener('pointercancel',clear);
  document.documentElement.addEventListener('pointerleave',clear);
  window.addEventListener('scroll',wake,{passive:true});
  window.addEventListener('resize',resize);
  document.documentElement.addEventListener('themechange',wake);
  document.addEventListener('visibilitychange',clear);
  reduced.addEventListener('change',resize);
  resize();
})();

// Keep the click point exact while the halo and controls ease into place.
(() => {
  const enabled = matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  if (!CSS.supports('translate','1px')) return;
  const root = document.documentElement;
  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden','true');
  const halo = cursor.appendChild(document.createElement('span'));
  document.body.append(cursor);
  const offsets = new Map();
  let active, x, y, hx, hy, frame, last;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const ease = 1 - Math.exp(-Math.min(50, now-last || 16)/65);
    last = now;
    hx += (x-hx)*ease;
    hy += (y-hy)*ease;
    halo.style.translate = (hx-x)+'px '+(hy-y)+'px';
    if (Math.hypot(hx-x,hy-y) > .1) schedule();
    for (const [el, pos] of offsets) {
      let dx = 0, dy = 0;
      if (el === active) {
        const rect = el.getBoundingClientRect();
        // Remove the previous displacement to avoid a feedback loop.
        dx = Math.tanh((x-rect.left+pos.x-rect.width/2)/40)*6;
        dy = Math.tanh((y-rect.top+pos.y-rect.height/2)/22)*4;
      }
      pos.x += (dx-pos.x)*ease;
      pos.y += (dy-pos.y)*ease;
      el.style.translate = pos.x+'px '+pos.y+'px';
      if (Math.hypot(dx-pos.x,dy-pos.y) > .04) schedule();
      else if (el !== active) {
        el.style.removeProperty('translate');
        offsets.delete(el);
      }
    }
  }
  function reset() {
    if (x === undefined) return;
    root.classList.remove('custom-pointer');
    cursor.classList.remove('hot','pressed');
    cancelAnimationFrame(frame);
    frame = 0;
    x = active = undefined;
    for (const el of offsets.keys()) el.style.removeProperty('translate');
    offsets.clear();
  }
  function track(e) {
    if (!enabled.matches || e.pointerType !== 'mouse' ||
        e.target.closest('#core, dialog, input, textarea, [contenteditable]') ||
        document.querySelector('dialog[open]')) return reset();
    if (x === undefined) {
      hx = e.clientX;
      hy = e.clientY;
      halo.style.translate = '0px 0px';
      root.classList.add('custom-pointer');
    }
    x = e.clientX;
    y = e.clientY;
    cursor.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    const control = e.target.closest('a[href],button:enabled');
    cursor.classList.toggle('hot',!!control);
    cursor.classList.toggle('pressed',!!(e.buttons & 1));
    active = control?.matches('.preview') ? control.querySelector('span') : control;
    if (active && !offsets.has(active)) offsets.set(active,{x:0,y:0});
    schedule();
  }
  for (const event of ['pointermove','pointerdown','pointerup'])
    window.addEventListener(event,track,{passive:true});
  window.addEventListener('scroll',()=>{
    if (active) {
      active = null;
      cursor.classList.remove('hot');
      schedule();
    }
  },{passive:true});
  for (const event of ['blur','keydown','pointercancel','pagehide','dragstart'])
    window.addEventListener(event,reset);
  root.addEventListener('pointerleave',reset);
  document.addEventListener('focusin',e=>{if(e.target.closest('dialog')) reset()});
  enabled.addEventListener('change',reset);
})();

(() => {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const filters = document.querySelector('.filters');
  const skills = [...document.querySelectorAll('.skills span')];
  filters.hidden = false;
  filters.addEventListener('click',event=>{
    const button = event.target.closest('[data-filter]');
    if (!button || button.getAttribute('aria-pressed')==='true') return;
    filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    let index=0;
    for (const skill of skills) {
      skill.hidden = button.dataset.filter!=='-1' && skill.dataset.group!==button.dataset.filter;
      if (!skill.hidden && !reduced.matches) {
        skill.animate?.([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
          {duration:280,delay:Math.min(index++,8)*22,easing:'ease-out',fill:'backwards'});
      }
    }
  });

  const rail=document.querySelector('.experience ol');
  const rows=[...rail.children];
  let queued=false;
  function progress(){
    queued=false;
    const box=rail.getBoundingClientRect();
    if ((box.top>innerHeight || box.bottom<0) && rail.style.getPropertyValue("--progress") === (box.top>0?"0":"1")) return;
    const y=innerHeight*.58-box.top;
    const fraction=reduced.matches?1:Math.min(1,Math.max(0,(y-11)/(box.height-11)));
    rail.style.setProperty('--progress',fraction);
    rows.forEach(row=>row.classList.toggle('reached',reduced.matches || row.offsetTop+parseFloat(getComputedStyle(row).paddingTop)+11<=y));
  }
  function schedule(){
    if (!queued){queued=true;requestAnimationFrame(progress)}
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  progress();

  const form=document.querySelector('#inquiry');
  const message=form.elements.message;
  message.addEventListener('input',()=>message.setCustomValidity(message.value.trim().length<10?'Please enter at least 10 characters.':''));
  const status=form.querySelector('[role="status"]');
  const body=()=>message.value.trim()+'\n\n'+form.elements.namedItem('name').value.trim()+'\n'+form.elements.email.value.trim();
  const recipient=document.querySelector('.mail a').href;
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (form.elements._honey.value) return;
    const url=recipient+'?subject=Portfolio%20inquiry&body='+encodeURIComponent(body());
    if (url.length>1950) {
      status.textContent='This draft is too long for some email apps. Copy the message and email me directly.';
      return;
    }
    status.textContent='Send the draft in your email app. If it didn’t open, copy the message and use the address above.';
    window.location.href=url;
  });
  document.querySelector('#draft').addEventListener('click',async()=>{
    if (!form.reportValidity() || form.elements._honey.value) return;
    try {
      await navigator.clipboard.writeText(body());
      status.textContent='Message copied. Paste it into an email to '+recipient.slice(7)+'.';
    } catch {
      message.focus();
      message.select();
      status.textContent='Copy the selected message and email me directly.';
    }
  });
  form.hidden=false;
})();
