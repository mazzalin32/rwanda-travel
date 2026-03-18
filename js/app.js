/**
 * Rwanda Travel — Premium App Logic
 * GSAP Animations, Theme Toggle, Gallery, Booking, Testimonials
 */
document.addEventListener('DOMContentLoaded', () => {

  // ===== LOADER =====
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    setTimeout(() => loader && loader.classList.add('hidden'), 600);
  });
  setTimeout(() => loader && loader.classList.add('hidden'), 3000); // fallback

  // ===== THEME TOGGLE =====
  const html = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const applyTheme = (dark) => {
    html.classList.toggle('dark', dark);
    localStorage.theme = dark ? 'dark' : 'light';
    if (themeBtn) themeBtn.innerHTML = dark
      ? '<i class="fa-solid fa-sun" style="color:#fbbf24"></i>'
      : '<i class="fa-solid fa-moon"></i>';
  };
  const prefersDark = localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyTheme(prefersDark);
  if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(!html.classList.contains('dark')));

  // ===== MOBILE MENU =====
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileClose = document.getElementById('mobileClose');
  if (hamburger) hamburger.addEventListener('click', () => mobileMenu.classList.add('open'));
  if (mobileClose) mobileClose.addEventListener('click', () => mobileMenu.classList.remove('open'));
  window.closeMobile = () => mobileMenu && mobileMenu.classList.remove('open');

  // ===== NAVBAR SCROLL =====
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  });

  // ===== SMOOTH SCROLL =====
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const id = a.getAttribute('href');
      if (id === '#') return window.scrollTo({ top: 0, behavior: 'smooth' });
      const el = document.querySelector(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ===== BACK TO TOP =====
  const btt = document.getElementById('backToTop');
  window.addEventListener('scroll', () => {
    if (btt) btt.classList.toggle('visible', window.scrollY > 500);
  });
  if (btt) btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ===== ANIMATED COUNTERS =====
  const counters = document.querySelectorAll('.counter');
  const animateCounter = (el) => {
    const target = +el.dataset.target;
    const duration = 2000;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease out cubic
      el.textContent = Math.floor(eased * target);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    };
    requestAnimationFrame(tick);
  };
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        counterObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => counterObserver.observe(c));

  // ===== SCROLL REVEAL (IntersectionObserver) =====
  const reveals = document.querySelectorAll('.reveal, .reveal-left');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  reveals.forEach(el => revealObserver.observe(el));

  // ===== GSAP ENHANCEMENTS =====
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    // Hero parallax
    gsap.to('#heroBgImg', {
      yPercent: 20, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    // Stagger destination cards
    gsap.utils.toArray('.dest-card').forEach((card, i) => {
      gsap.fromTo(card, { y: 60, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.7, delay: (i % 4) * 0.1,
        scrollTrigger: { trigger: card, start: 'top 88%' }
      });
    });

    // Stagger tour cards
    gsap.utils.toArray('.tour-card').forEach((card, i) => {
      gsap.fromTo(card, { y: 50, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.7, delay: (i % 3) * 0.12,
        scrollTrigger: { trigger: card, start: 'top 88%' }
      });
    });

    // Gallery items stagger
    gsap.utils.toArray('.gallery-item').forEach((item, i) => {
      gsap.fromTo(item, { scale: 0.92, opacity: 0 }, {
        scale: 1, opacity: 1, duration: 0.6, delay: (i % 4) * 0.08,
        scrollTrigger: { trigger: item, start: 'top 90%' }
      });
    });
  }

  // ===== GALLERY FILTERING =====
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      galleryItems.forEach(item => {
        const show = filter === 'all' || item.dataset.cat === filter;
        item.style.display = show ? 'block' : 'none';
        if (show) {
          item.style.opacity = '0';
          item.style.transform = 'scale(0.95)';
          setTimeout(() => {
            item.style.transition = 'opacity 0.4s, transform 0.4s';
            item.style.opacity = '1';
            item.style.transform = 'scale(1)';
          }, 50);
        }
      });
    });
  });

  // ===== LIGHTBOX =====
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      const caption = item.querySelector('.gallery-item-overlay span');
      if (lightbox && img) {
        lightboxImg.src = img.src.replace('w=700', 'w=1400');
        lightboxImg.alt = img.alt;
        lightboxCaption.textContent = caption ? caption.textContent : '';
        lightbox.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  const closeLightbox = () => {
    if (lightbox) { lightbox.classList.remove('open'); document.body.style.overflow = ''; }
  };
  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

  // ===== TESTIMONIALS CAROUSEL =====
  const testimonials = document.querySelectorAll('.testimonial');
  const dots = document.querySelectorAll('.testimonial-dot');
  let currentTestimonial = 0;

  const showTestimonial = (idx) => {
    testimonials.forEach(t => t.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));
    if (testimonials[idx]) testimonials[idx].classList.add('active');
    if (dots[idx]) dots[idx].classList.add('active');
    currentTestimonial = idx;
  };

  dots.forEach(dot => {
    dot.addEventListener('click', () => showTestimonial(+dot.dataset.idx));
  });

  // Auto rotate testimonials
  if (testimonials.length > 1) {
    setInterval(() => {
      showTestimonial((currentTestimonial + 1) % testimonials.length);
    }, 5000);
  }

  // ===== TOAST =====
  window.showToast = (msg) => {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3500);
  };

  // ===== BOOKING FORM =====
  const bookingForm = document.getElementById('bookingForm');
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(bookingForm));
      // Validate dates
      if (data.check_in && data.check_out && data.check_in >= data.check_out) {
        showToast('Departure date must be after arrival date.');
        return;
      }
      try {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (res.ok) {
          showToast('🎉 Booking submitted! We\'ll contact you within 24 hours.');
          bookingForm.reset();
        } else {
          throw new Error('Server error');
        }
      } catch {
        // Fallback: store locally if server unavailable
        const bookings = JSON.parse(localStorage.getItem('rw_bookings') || '[]');
        bookings.push({ ...data, created_at: new Date().toISOString() });
        localStorage.setItem('rw_bookings', JSON.stringify(bookings));
        showToast('🎉 Booking saved! We\'ll be in touch soon.');
        bookingForm.reset();
      }
    });
  }

  // ===== INQUIRY FORM =====
  const inquiryForm = document.getElementById('inquiryForm');
  if (inquiryForm) {
    inquiryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(inquiryForm));
      try {
        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (res.ok) {
          showToast('✉️ Message sent! We\'ll reply within 24 hours.');
          inquiryForm.reset();
        } else {
          throw new Error('Server error');
        }
      } catch {
        const inquiries = JSON.parse(localStorage.getItem('rw_inquiries') || '[]');
        inquiries.push({ ...data, created_at: new Date().toISOString() });
        localStorage.setItem('rw_inquiries', JSON.stringify(inquiries));
        showToast('✉️ Message saved! We\'ll reply soon.');
        inquiryForm.reset();
      }
    });
  }

  // ===== NEWSLETTER FORM =====
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(newsletterForm));
      try {
        const res = await fetch('/api/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (res.ok) {
          showToast('📬 Subscribed! Welcome to the adventure.');
          newsletterForm.reset();
        } else {
          showToast('❌ Subscription failed. Please try again.');
        }
      } catch {
        showToast('❌ Network error. Please check connection.');
      }
    });
  }

  // ===== LAZY LOADING IMAGES =====
  if ('IntersectionObserver' in window) {
    const imgObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const img = e.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          imgObserver.unobserve(img);
        }
      });
    }, { rootMargin: '200px' });
    document.querySelectorAll('img[data-src]').forEach(img => imgObserver.observe(img));
  }

  // ===== CARD TILT EFFECT =====
  document.querySelectorAll('.dest-card, .tour-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      if (window.matchMedia('(hover: none)').matches) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.5s ease';
    });
  });

});