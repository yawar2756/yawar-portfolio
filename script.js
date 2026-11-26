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

  document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    const label = btn.textContent;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Copied';
      btn.setAttribute('aria-live', 'polite');
    } catch (error) {
      window.location.href = `mailto:${btn.dataset.copy}`;
    }
    window.setTimeout(() => {
      btn.textContent = label;
      btn.removeAttribute('aria-live');
    }, 2000);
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

  const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const trackedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;

      navLinks.forEach((link) => {
        const active = link.getAttribute('href') === `#${visible.target.id}`;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-20% 0px -65%', threshold: [0, 0.25, 0.5] });

    trackedSections.forEach((section) => sectionObserver.observe(section));
  }
})();
