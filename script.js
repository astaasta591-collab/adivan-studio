/* ==========================================================================
   ADIVAN STUDIO — MAIN SCRIPT
   Handles: loader, nav, cursor, counters, before/after slider, process
   timeline, FAQ accordion, form validation, AOS/GSAP/Swiper/GLightbox init,
   scroll progress bar, back-to-top, ripple buttons.
   ========================================================================== */

/* ------------------------------------------------------------
   MOBILE VIEWPORT HEIGHT FIX
   Mobile browsers (esp. iOS Safari) resize their address bar,
   which makes "100vh" jump/cut off content. We measure the real
   visible height in JS and expose it as --vh for CSS to use.
   Runs immediately (outside DOMContentLoaded) so it's ready
   before first paint.
------------------------------------------------------------ */
function setViewportHeight() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}
setViewportHeight();
window.addEventListener('resize', setViewportHeight);
window.addEventListener('orientationchange', setViewportHeight);

document.addEventListener('DOMContentLoaded', () => {

  /* ------------------------------------------------------------
     0. FOOTER YEAR
  ------------------------------------------------------------ */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ------------------------------------------------------------
     1. LOADING SCREEN
     Plays the logo-draw animation, then splits the curtain and
     removes the loader from the DOM flow.
  ------------------------------------------------------------ */
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    setTimeout(() => {
      loader.classList.add('loader-hide');
      document.body.style.overflow = '';
      setTimeout(() => loader.classList.add('loader-done'), 1050);
    }, 1900);
  });
  // Prevent scroll while loading
  document.body.style.overflow = 'hidden';

  /* ------------------------------------------------------------
     2. AOS INIT
  ------------------------------------------------------------ */
  if (window.AOS) {
    AOS.init({
      duration: 900,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60
    });
  }

  /* ------------------------------------------------------------
     3. STICKY NAV + ACTIVE LINK ON SCROLL
  ------------------------------------------------------------ */
  const siteNav = document.getElementById('siteNav');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  function handleNavScroll() {
    if (window.scrollY > 60) {
      siteNav.classList.add('scrolled');
    } else {
      siteNav.classList.remove('scrolled');
    }

    // Scroll progress bar
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    const bar = document.getElementById('scrollProgressBar');
    if (bar) bar.style.width = progress + '%';

    // Back to top visibility
    const backToTop = document.getElementById('backToTop');
    if (backToTop) backToTop.classList.toggle('show', scrollTop > 500);

    // Active section highlighting
    let currentId = '';
    sections.forEach(sec => {
      const top = sec.offsetTop - 140;
      if (scrollTop >= top) currentId = sec.getAttribute('id');
    });
    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
    });
  }
  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll();

  /* ------------------------------------------------------------
     4. MOBILE NAV TOGGLE
  ------------------------------------------------------------ */
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  navToggle.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
    navToggle.classList.toggle('active', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      navToggle.setAttribute('aria-expanded', false);
      document.body.style.overflow = '';
    });
  });

  /* ------------------------------------------------------------
     5. CUSTOM CURSOR
  ------------------------------------------------------------ */
  const cursorDot = document.querySelector('.cursor-dot');
  const cursorRing = document.querySelector('.cursor-ring');
  if (window.matchMedia('(hover: hover)').matches) {
    let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;
    window.addEventListener('mousemove', e => {
      mouseX = e.clientX; mouseY = e.clientY;
      cursorDot.style.left = mouseX + 'px';
      cursorDot.style.top = mouseY + 'px';
    });
    (function animateRing() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      cursorRing.style.left = ringX + 'px';
      cursorRing.style.top = ringY + 'px';
      requestAnimationFrame(animateRing);
    })();
    document.querySelectorAll('a, button, .portfolio-item, .service-card').forEach(el => {
      el.addEventListener('mouseenter', () => cursorRing.classList.add('hovered'));
      el.addEventListener('mouseleave', () => cursorRing.classList.remove('hovered'));
    });
  }

  /* ------------------------------------------------------------
     6. HERO PARALLAX (GSAP)
  ------------------------------------------------------------ */
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.to('#heroBg img', {
      yPercent: 18,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });
  }

  /* ------------------------------------------------------------
     7. ANIMATED STAT COUNTERS (triggers when in view)
  ------------------------------------------------------------ */
  const statNumbers = document.querySelectorAll('.stat-number');
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });
  statNumbers.forEach(el => counterObserver.observe(el));

  function animateCounter(el) {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 1800;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.floor(eased * target) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target + suffix;
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------
     8. BEFORE / AFTER COMPARISON SLIDER
  ------------------------------------------------------------ */
  const baSlider = document.getElementById('baSlider');
  const baAfter = document.getElementById('baAfter');
  const baHandle = document.getElementById('baHandle');
  let dragging = false;

  function setBaPosition(clientX) {
    const rect = baSlider.getBoundingClientRect();
    let pct = ((clientX - rect.left) / rect.width) * 100;
    pct = Math.max(0, Math.min(100, pct));
    baAfter.style.clipPath = `inset(0 0 0 ${pct}%)`;
    baHandle.style.left = pct + '%';
  }

  baHandle.addEventListener('mousedown', () => dragging = true);
  window.addEventListener('mouseup', () => dragging = false);
  window.addEventListener('mousemove', e => { if (dragging) setBaPosition(e.clientX); });

  baHandle.addEventListener('touchstart', () => dragging = true, { passive: true });
  window.addEventListener('touchend', () => dragging = false);
  window.addEventListener('touchmove', e => {
    if (dragging && e.touches[0]) setBaPosition(e.touches[0].clientX);
  }, { passive: true });

  baSlider.addEventListener('click', e => setBaPosition(e.clientX));

  /* ------------------------------------------------------------
     9. DESIGN PROCESS TIMELINE FILL
  ------------------------------------------------------------ */
  const processFill = document.getElementById('processFill');
  const processSection = document.querySelector('.process-timeline');
  if (processSection) {
    const processObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          processFill.style.width = '100%';
          processObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    processObserver.observe(processSection);
  }

  /* ------------------------------------------------------------
     10. TESTIMONIALS SWIPER
  ------------------------------------------------------------ */
  if (window.Swiper) {
    new Swiper('.testimonial-swiper', {
      loop: true,
      autoHeight: true,
      spaceBetween: 30,
      pagination: { el: '.swiper-pagination', clickable: true },
      autoplay: { delay: 6000, disableOnInteraction: false }
    });
  }

  /* ------------------------------------------------------------
     11. FAQ ACCORDION
  ------------------------------------------------------------ */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    question.addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      faqItems.forEach(i => i.classList.remove('active'));
      if (!isActive) item.classList.add('active');
    });
  });

  /* ------------------------------------------------------------
     12. GLIGHTBOX INIT (for any future gallery/lightbox links)
  ------------------------------------------------------------ */
  if (window.GLightbox) {
    GLightbox({ selector: '.glightbox' });
  }

  /* ------------------------------------------------------------
     13. CONTACT FORM (client-side validation + success message)
  ------------------------------------------------------------ */
  const contactForm = document.getElementById('contactForm');
  const formSuccess = document.getElementById('formSuccess');
  if (contactForm) {
    contactForm.addEventListener('submit', e => {
      e.preventDefault();
      if (contactForm.checkValidity()) {
        formSuccess.classList.add('show');
        contactForm.reset();
        setTimeout(() => formSuccess.classList.remove('show'), 6000);
      } else {
        contactForm.reportValidity();
      }
    });
  }

  /* ------------------------------------------------------------
     14. NEWSLETTER FORM
  ------------------------------------------------------------ */
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterSuccess = document.getElementById('newsletterSuccess');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', e => {
      e.preventDefault();
      newsletterSuccess.classList.add('show');
      newsletterForm.reset();
      setTimeout(() => newsletterSuccess.classList.remove('show'), 6000);
    });
  }

  /* ------------------------------------------------------------
     15. BACK TO TOP
  ------------------------------------------------------------ */
  const backToTop = document.getElementById('backToTop');
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ------------------------------------------------------------
     16. BUTTON RIPPLE EFFECT
  ------------------------------------------------------------ */
  document.querySelectorAll('.ripple').forEach(btn => {
    btn.addEventListener('click', function (e) {
      const rect = this.getBoundingClientRect();
      const circle = document.createElement('span');
      const size = Math.max(rect.width, rect.height);
      circle.className = 'ripple-circle';
      circle.style.width = circle.style.height = size + 'px';
      circle.style.left = (e.clientX - rect.left - size / 2) + 'px';
      circle.style.top = (e.clientY - rect.top - size / 2) + 'px';
      this.appendChild(circle);
      setTimeout(() => circle.remove(), 650);
    });
  });

});
