/* ============================================================
   YAJNAVALKYA YOGA KENDRA — Main JavaScript
   Smooth interactions, scroll reveals, navigation
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ---- Navigation scroll effect ----
  const nav = document.querySelector('.nav');
  const handleNavScroll = () => {
    if (window.scrollY > 50) {
      nav?.classList.add('scrolled');
    } else {
      nav?.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll();


  // ---- Mobile menu toggle ----
  const hamburger = document.querySelector('.nav__hamburger');
  const navLinks = document.querySelector('.nav__links');

  hamburger?.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks?.classList.toggle('open');
    document.body.style.overflow = navLinks?.classList.contains('open') ? 'hidden' : '';
  });

  // Close mobile menu when clicking a link
  navLinks?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger?.classList.remove('active');
      navLinks?.classList.remove('open');
      document.body.style.overflow = '';
    });
  });


  // ---- Active nav link highlight (supports Cloudflare Pretty URLs & .html) ----
  const rawSegment = window.location.pathname.split('/').filter(Boolean).pop() || 'index';
  const currentSlug = rawSegment.replace(/\.html$/i, '');
  document.querySelectorAll('.nav__link').forEach(link => {
    const href = link.getAttribute('href') || '';
    if (href.startsWith('#')) return;
    const linkSlug = (href.split('/').filter(Boolean).pop() || '').replace(/\.html$/i, '');
    if (linkSlug === currentSlug) {
      link.classList.add('active');
    }
  });


  // ---- Scroll Reveal Animation ----
  const revealElements = document.querySelectorAll('.reveal, .stagger-children');
  
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        // Optionally unobserve after reveal
        // revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
  });

  revealElements.forEach(el => revealObserver.observe(el));


  // ---- Smooth scroll for anchor links (clears fixed nav + optional notice ribbon) ----
  const getHeaderOffset = () => {
    const navHeight = nav?.offsetHeight || 80;
    const ribbon = document.getElementById('noticeRibbon');
    const ribbonHeight = ribbon?.classList.contains('visible') ? ribbon.offsetHeight : 0;
    return navHeight + ribbonHeight;
  };

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
        window.scrollTo({
          top: Math.max(0, targetPosition),
          behavior: 'smooth'
        });
      }
    });
  });


  // ---- Lightbox for gallery & stage images ----
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = lightbox?.querySelector('img');
  
  document.querySelectorAll('.gallery__item, .storyteller__stage, [data-lightbox]').forEach(item => {
    item.addEventListener('click', () => {
      const img = item.tagName === 'IMG' ? item : item.querySelector('img');
      if (img && lightboxImg && lightbox) {
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.classList.contains('lightbox__close')) {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('active')) {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
    }
  });


  // ---- Reusable Tab Groups (Sanctuary Explorer & Practice Tabs) ----
  document.querySelectorAll('[data-tab-group]').forEach(group => {
    const buttons = group.querySelectorAll('[data-tab-target]');
    const panels = group.querySelectorAll('[data-tab-panel]');

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab-target');
        buttons.forEach(b => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        panels.forEach(panel => {
          const isMatch = panel.getAttribute('data-tab-panel') === target;
          panel.classList.toggle('active', isMatch);
        });
      });
    });
  });


  // ---- Schedule Mode Filter (At Kendra vs Separate Online) ----
  const modeButtons = document.querySelectorAll('[data-mode-filter]');
  const scheduleCards = document.querySelectorAll('[data-batch-modes]');

  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode-filter');
      modeButtons.forEach(b => b.classList.toggle('active', b === btn));

      scheduleCards.forEach(card => {
        const modes = (card.getAttribute('data-batch-modes') || '').split(/\s+/);
        const show = mode === 'all' || modes.includes(mode);
        card.classList.toggle('is-hidden', !show);
      });
    });
  });


  // ---- Mural & Space Storyteller (About Page) ----
  const stageImg = document.getElementById('storyStageImg');
  const stageTitle = document.getElementById('storyStageTitle');
  const stageDesc = document.getElementById('storyStageDesc');
  const storyThumbs = document.querySelectorAll('.storyteller__thumb');

  storyThumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
      storyThumbs.forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      if (stageImg) {
        stageImg.src = thumb.getAttribute('data-src') || '';
        stageImg.alt = thumb.getAttribute('data-title') || '';
      }
      if (stageTitle) stageTitle.textContent = thumb.getAttribute('data-title') || '';
      if (stageDesc) stageDesc.textContent = thumb.getAttribute('data-desc') || '';
    });
  });


  // ---- Collapsible Accordion Panels ----
  document.querySelectorAll('[data-accordion-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-accordion-toggle');
      const panel = targetId ? document.getElementById(targetId) : null;
      if (!panel) return;
      const isOpen = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      const labelClosed = btn.getAttribute('data-label-closed') || btn.textContent;
      const labelOpen = btn.getAttribute('data-label-open') || labelClosed;
      btn.textContent = isOpen ? labelOpen : labelClosed;
    });
  });


  // ---- Smooth Walkthrough Dock & Sanctuary Compass (Home) ----
  const walkthroughDock = document.getElementById('walkthroughDock');
  const compassRail = document.getElementById('compassRail');
  const stepSections = Array.from(document.querySelectorAll('[data-step]'));

  if (walkthroughDock && stepSections.length) {
    const dockStepText = document.getElementById('dockStepText');
    const dockDotsContainer = document.getElementById('dockDots');
    const dockPrevBtn = document.getElementById('dockPrevBtn');
    const dockNextBtn = document.getElementById('dockNextBtn');
    const anchorLinks = document.querySelectorAll('.nav__link[href^="#"]');
    const compassLinks = document.querySelectorAll('.compass-rail__item[href^="#"]');
    let activeIdx = 0;

    if (dockDotsContainer) {
      dockDotsContainer.innerHTML = stepSections
        .map((_, i) => `<span class="dock-dot${i === 0 ? ' active' : ''}"></span>`)
        .join('');
    }
    const dockDots = dockDotsContainer ? Array.from(dockDotsContainer.querySelectorAll('.dock-dot')) : [];

    const scrollToSection = (el) => {
      const y = el.getBoundingClientRect().top + window.scrollY - getHeaderOffset() + 8;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    };

    const syncDock = (idx) => {
      activeIdx = idx;
      const sec = stepSections[idx];
      const title = sec.getAttribute('data-step-title') || '';
      const nextSec = stepSections[idx + 1];
      const nextTitle = nextSec ? nextSec.getAttribute('data-step-title') : null;

      if (dockStepText) dockStepText.textContent = title;
      dockDots.forEach((dot, i) => dot.classList.toggle('active', i === idx));

      if (dockPrevBtn) dockPrevBtn.disabled = idx === 0;
      if (dockNextBtn) {
        dockNextBtn.textContent = nextTitle ? `${nextTitle} ↓` : 'Top ↑';
      }

      const secId = `#${sec.id}`;
      anchorLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === secId);
      });
      compassLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === secId);
      });
    };

    const stepObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = stepSections.indexOf(entry.target);
          if (idx !== -1) syncDock(idx);
        }
      });
    }, { rootMargin: '-35% 0px -45% 0px', threshold: 0 });

    stepSections.forEach(sec => stepObserver.observe(sec));

    const toggleDockVisibility = () => {
      const show = window.scrollY > 220;
      walkthroughDock.classList.toggle('visible', show);
      compassRail?.classList.toggle('visible', show);
    };
    window.addEventListener('scroll', toggleDockVisibility, { passive: true });
    toggleDockVisibility();
    syncDock(0);

    dockPrevBtn?.addEventListener('click', () => {
      if (activeIdx > 0) scrollToSection(stepSections[activeIdx - 1]);
    });
    dockNextBtn?.addEventListener('click', () => {
      if (activeIdx < stepSections.length - 1) {
        scrollToSection(stepSections[activeIdx + 1]);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }


  // ---- Contact Form Handler (Cloudflare Pages Function + Resend + Serene Post-Submit Card) ----
  const contactForm = document.getElementById('contactForm');
  const formSuccessCard = document.getElementById('formSuccessCard');

  const escapeHtml = (str) => str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const requiredFields = contactForm.querySelectorAll('[required]');
    let isValid = true;

    requiredFields.forEach(field => {
      if (!field.value.trim()) {
        field.style.borderColor = 'var(--color-terracotta)';
        isValid = false;
      } else {
        field.style.borderColor = '';
      }
    });

    if (!isValid) return;

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    const name = contactForm.querySelector('#name')?.value.trim() || 'Friend';
    const phone = contactForm.querySelector('#phone')?.value.trim() || 'Not provided';
    const email = contactForm.querySelector('#email')?.value.trim() || '';
    const batchText = contactForm.querySelector('#batch')?.value || 'Flexible / Any';
    const interestText = contactForm.querySelector('#interest')?.value || 'General Inquiry';
    const message = contactForm.querySelector('#message')?.value.trim() || '';
    const botField = contactForm.querySelector('[name="bot-field"]')?.value || '';

    const formattedText = [
      'Namaste Yajnavalkya Yoga Kendra,',
      '',
      'I would like to share an inquiry:',
      '',
      `*Name:* ${name}`,
      `*Phone:* ${phone}`,
      `*Email:* ${email}`,
      '',
      `*Preferred Batch:* ${batchText}`,
      `*Focus Area:* ${interestText}`,
      '',
      '*Message:*',
      message
    ].join('\n');

    const waUrl = `https://wa.me/919241381238?text=${encodeURIComponent(formattedText)}`;
    const mailtoUrl = `mailto:sumathikrishnamurti@gmail.com?subject=${encodeURIComponent(`YYK Inquiry from ${name}`)}&body=${encodeURIComponent(formattedText)}`;

    const isFile = window.location.protocol === 'file:';
    const isLocal = ['localhost', '127.0.0.1', ''].includes(window.location.hostname) || isFile;
    let sentSuccessfully = false;

    if (!isFile) {
      try {
        const res = await fetch('/api/inquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            phone,
            email,
            batch: batchText,
            interest: interestText,
            message,
            'bot-field': botField
          })
        });
        sentSuccessfully = res.ok;
        if (!res.ok) {
          console.error('Inquiry submission failed with status:', res.status);
        }
      } catch (err) {
        console.error('Inquiry submission error:', err);
        sentSuccessfully = false;
      }
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHtml;
    }

    if (formSuccessCard) {
      const safeName = escapeHtml(name);
      const safeBatch = escapeHtml(batchText);
      const safeInterest = escapeHtml(interestText);

      if (sentSuccessfully) {
        contactForm.reset();
        formSuccessCard.innerHTML = `
          <div class="form-success__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <span class="form-success__om">ॐ</span>
          <h3>Namaste, ${safeName}!</h3>
          <p>Your inquiry has been received by Yajnavalkya Yoga Kendra. Sumathi S will get back to you shortly.</p>
          <div class="form-success__summary">
            <strong>Batch:</strong> ${safeBatch} &nbsp;·&nbsp; <strong>Focus:</strong> ${safeInterest}
          </div>
          <div class="form-success__actions">
            <button type="button" id="sendAnotherBtn" class="btn btn--outline-dark">Send Another Inquiry</button>
            <a href="${waUrl}" target="_blank" rel="noopener" class="btn btn--primary">Chat on WhatsApp</a>
          </div>
        `;
      } else {
        formSuccessCard.innerHTML = `
          <div class="form-success__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <span class="form-success__om">ॐ</span>
          <h3>${isLocal ? 'Inquiry Prepared' : 'Almost There'}</h3>
          <p>${isLocal ? 'Automated form delivery activates once deployed to Cloudflare Pages. Send your prepared inquiry directly via Email or WhatsApp:' : 'Automatic submission could not complete right now. Please send your prepared inquiry via Email or WhatsApp:'}</p>
          <div class="form-success__summary">
            <strong>Batch:</strong> ${safeBatch} &nbsp;·&nbsp; <strong>Focus:</strong> ${safeInterest}
          </div>
          <div class="form-success__actions">
            <a href="${mailtoUrl}" class="btn btn--primary">Send via Email</a>
            <a href="${waUrl}" target="_blank" rel="noopener" class="btn btn--outline-dark">Send via WhatsApp</a>
            <button type="button" id="sendAnotherBtn" class="btn btn--outline-dark">Edit Inquiry</button>
          </div>
        `;
      }

      contactForm.classList.add('is-hidden');
      formSuccessCard.classList.add('visible');
      formSuccessCard.scrollIntoView({ behavior: 'smooth', block: 'center' });

      document.getElementById('sendAnotherBtn')?.addEventListener('click', () => {
        formSuccessCard.classList.remove('visible');
        contactForm.classList.remove('is-hidden');
      });
    }
  });


  // ---- Parallax effect on hero ----
  const heroBg = document.querySelector('.hero__bg img');
  if (heroBg) {
    window.addEventListener('scroll', () => {
      const scrolled = window.scrollY;
      if (scrolled < window.innerHeight) {
        heroBg.style.transform = `translateY(${scrolled * 0.3}px) scale(1.1)`;
      }
    }, { passive: true });
  }


  // ---- Counter animation for stats ----
  const counters = document.querySelectorAll('.stat__number');
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const target = parseInt(entry.target.dataset.count);
        const suffix = entry.target.dataset.suffix || '';
        animateCounter(entry.target, 0, target, 2000, suffix);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(counter => counterObserver.observe(counter));

  function animateCounter(element, start, end, duration, suffix) {
    const startTime = performance.now();
    
    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(start + (end - start) * eased);
      
      element.textContent = current + suffix;
      
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }
    
    requestAnimationFrame(update);
  }

});
