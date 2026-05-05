document.documentElement.classList.add('js');

// Hamburger menu
const hamburger = document.querySelector('.nav-hamburger');
const mobileMenu = document.querySelector('.nav-mobile-menu');

if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen);
    mobileMenu.setAttribute('aria-hidden', !isOpen);
  });

  // Close menu when a link is tapped
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-hidden', 'true');
    });
  });
}

// Nav — stronger frosted blur when scrolled (readable contrast on text + logo)
const siteNav = document.querySelector('nav');
if (siteNav) {
  const scrollThreshold = 12;
  let ticking = false;
  function updateNavScrolled() {
    const y = window.scrollY || document.documentElement.scrollTop;
    siteNav.classList.toggle('nav--scrolled', y > scrollThreshold);
    ticking = false;
  }
  function onNavScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateNavScrolled);
    }
  }
  window.addEventListener('scroll', onNavScroll, { passive: true });
  window.addEventListener('load', updateNavScrolled);
  updateNavScrolled();
}

// Process step flow — 2×2 grid + highlight follows active cell
const processStepflow = document.querySelector('[data-process-stepflow]');
if (processStepflow) {
  const steps = processStepflow.querySelector('.process-stepflow__steps');
  const rows = steps ? [...steps.querySelectorAll('.process-stepflow__row')] : [];
  const highlight = processStepflow.querySelector('.process-stepflow__highlight');
  const rail = processStepflow.querySelector('.process-stepflow__rail');

  function syncHighlight(index) {
    if (!highlight || !rows[index]) return;
    const row = rows[index];
    highlight.style.width = `${row.offsetWidth}px`;
    highlight.style.height = `${row.offsetHeight}px`;
    highlight.style.transform = `translate(${row.offsetLeft}px, ${row.offsetTop}px)`;
  }

  function activate(index) {
    const i = Math.max(0, Math.min(index, rows.length - 1));
    rows.forEach((row, j) => {
      const on = j === i;
      row.classList.toggle('is-active', on);
      if (on) row.setAttribute('aria-current', 'step');
      else row.removeAttribute('aria-current');
    });
    processStepflow.dataset.active = String(i);
    syncHighlight(i);
  }

  rows.forEach((row, i) => {
    row.addEventListener('mouseenter', () => activate(i));
    row.addEventListener('focusin', () => activate(i));
    row.addEventListener('click', () => activate(i));
  });

  if ('ResizeObserver' in window && steps) {
    const ro = new ResizeObserver(() => activate(Number(processStepflow.dataset.active) || 0));
    ro.observe(steps);
  }
  window.addEventListener('resize', () => activate(Number(processStepflow.dataset.active) || 0));

  requestAnimationFrame(() => activate(0));
}

// Scroll reveal animations for cards and action elements
const motionTargets = document.querySelectorAll(
  '.hero-ctas .btn, #work-showcase-root, .process-stepflow, .included-shell, .faq-item'
);

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });

  motionTargets.forEach(el => {
    el.classList.add('animate-on-scroll');
    revealObserver.observe(el);
  });
} else {
  motionTargets.forEach(el => el.classList.add('in-view'));
}
