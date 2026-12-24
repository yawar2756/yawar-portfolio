(() => {
  'use strict';

  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('primaryNav');
  const progress = document.getElementById('scrollProgress');
  const year = document.getElementById('year');
  const profilePhoto = document.getElementById('profilePhoto');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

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
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 680) closeMenu();
    }, { passive: true });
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

  // Use the viewport height for the reading line, including on wide screens.
  const sections = [...document.querySelectorAll('.primary-nav a[href^="#"]')]
    .map(link => ({ link, target: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.target);
  let currentLink;
  let scrollQueued = false;

  const updateProgress = () => {
    scrollQueued = false;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) {
      const percentage = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
      progress.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
    }

    const atEnd = scrollable > 0 && window.scrollY >= scrollable - 1;
    const readingLine = window.innerHeight * 0.35;
    let active = null;
    for (const { link, target } of sections) {
      if (atEnd || target.getBoundingClientRect().top <= readingLine) active = link;
    }
    if (active === currentLink) return;
    currentLink = active;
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

  // Show the initials if the portrait cannot load.
  const showPhotoFallback = () => {
    if (profilePhoto) profilePhoto.style.display = 'none';
  };
  if (profilePhoto) {
    profilePhoto.addEventListener('error', showPhotoFallback, { once: true });
    if (profilePhoto.complete && profilePhoto.naturalWidth === 0) showPhotoFallback();
  }
})();
