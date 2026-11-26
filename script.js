(() => {
  'use strict';

  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('primaryNav');
  const progress = document.getElementById('scrollProgress');
  const year = document.getElementById('year');
  const portrait = document.querySelector('.portrait-visual');
  const profilePhoto = document.getElementById('profilePhoto');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;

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
    });

    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // Reveal animations are progressive enhancement. The document stays visible
  // unless the observer is successfully created.
  const revealItems = [...document.querySelectorAll('.reveal')];
  if (!reduceMotion && 'IntersectionObserver' in window && revealItems.length) {
    try {
      const observer = new IntersectionObserver((entries, instance) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            instance.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

      revealItems.forEach((item) => observer.observe(item));
      document.documentElement.classList.add('motion-ready');

      // Safety net: no section can remain hidden indefinitely if an observer
      // callback is skipped by a browser or an aggressive page-restoration path.
      window.setTimeout(() => {
        revealItems.forEach((item) => item.classList.add('visible'));
        observer.disconnect();
      }, 4500);
    } catch (error) {
      revealItems.forEach((item) => item.classList.add('visible'));
    }
  } else {
    revealItems.forEach((item) => item.classList.add('visible'));
  }

  // Reading progress indicator.
  let scrollQueued = false;
  const updateProgress = () => {
    if (!progress) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percentage = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
    scrollQueued = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollQueued) {
      window.requestAnimationFrame(updateProgress);
      scrollQueued = true;
    }
  }, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  // Very subtle portrait parallax for a mouse/trackpad. Disabled on touch and
  // for visitors who have requested reduced motion.
  if (portrait && !reduceMotion && finePointer) {
    portrait.addEventListener('pointermove', (event) => {
      const rect = portrait.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      portrait.style.setProperty('--pointer-x', `${x * 6}px`);
      portrait.style.setProperty('--pointer-y', `${y * 6}px`);
    });
    portrait.addEventListener('pointerleave', () => {
      portrait.style.setProperty('--pointer-x', '0px');
      portrait.style.setProperty('--pointer-y', '0px');
    });
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    const label = btn.textContent;
    try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied'; }
    catch (e) { btn.textContent = btn.dataset.copy; }
    setTimeout(() => { btn.textContent = label; }, 2000);
  }));

  // If GitHub is unreachable, hide the broken image and reveal the designed
  // initials fallback already present underneath it.
  const showPhotoFallback = () => {
    if (profilePhoto) profilePhoto.style.display = 'none';
  };
  if (profilePhoto) {
    profilePhoto.addEventListener('error', showPhotoFallback, { once: true });
    if (profilePhoto.complete && profilePhoto.naturalWidth === 0) showPhotoFallback();
  }
})();
