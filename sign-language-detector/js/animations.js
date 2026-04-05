// ============================================================
// animations.js — Scroll animations and interactive effects
// ============================================================

/**
 * Intersection Observer for scroll-triggered animations
 */
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

/**
 * Observe all elements with animation triggers
 */
function initScrollAnimations() {
  const animatedElements = document.querySelectorAll(
    '.info-card, .gesture-card, .detection-card, .status-card, .history-card, .camera-wrapper'
  );

  animatedElements.forEach((el) => {
    if (!el.classList.contains('visible')) {
      observer.observe(el);
    }
  });
}

/**
 * Parallax effect on scroll
 */
function initParallax() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const scrollPercent = scrollY / window.innerHeight;
    
    const bg1 = hero.querySelector('.hero::before');
    if (hero.style.backgroundPosition === '') {
      hero.style.backgroundPosition = `0% ${scrollPercent * 50}%`;
    }
  }, { passive: true });
}

/**
 * Smooth navigation link animations
 */
function initNavLinks() {
  const navLinks = document.querySelectorAll('.nav-link');
  
  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const target = link.getAttribute('href');
      if (target.startsWith('#')) {
        e.preventDefault();
        const section = document.querySelector(target);
        if (section) {
          section.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });
}

/**
 * Interactive hover effects for gesture cards
 */
function initGestureCardEffects() {
  const gestureCards = document.querySelectorAll('.gesture-card');
  
  gestureCards.forEach((card) => {
    let isAnimating = false;

    card.addEventListener('mouseenter', () => {
      if (!isAnimating) {
        isAnimating = true;
        const emoji = card.querySelector('.gesture-card-emoji');
        
        // Rotate and scale emoji
        if (emoji) {
          emoji.style.animation = 'none';
          setTimeout(() => {
            emoji.style.animation = 'emojiRotate 0.6s ease-out, emojiPulse 0.6s ease-out';
          }, 10);
        }

        setTimeout(() => {
          isAnimating = false;
        }, 600);
      }
    });

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Calculate perspective transform
      const xPercent = (x / rect.width - 0.5) * 20;
      const yPercent = (y / rect.height - 0.5) * 20;
      
      card.style.setProperty('--mouse-x', `${xPercent}deg`);
      card.style.setProperty('--mouse-y', `${yPercent}deg`);
    });

    card.addEventListener('mouseleave', () => {
      const emoji = card.querySelector('.gesture-card-emoji');
      if (emoji) {
        emoji.style.animation = 'none';
      }
      card.style.setProperty('--mouse-x', '0deg');
      card.style.setProperty('--mouse-y', '0deg');
    });
    
    // Add click ripple effect
    card.addEventListener('click', (e) => {
      createRippleEffect(e);
    });
  });
}

/**
 * Create ripple effect on click
 */
function createRippleEffect(event) {
  const card = event.currentTarget;
  const ripple = document.createElement('span');
  
  const rect = card.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  const x = event.clientX - rect.left - size / 2;
  const y = event.clientY - rect.top - size / 2;
  
  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = x + 'px';
  ripple.style.top = y + 'px';
  ripple.classList.add('ripple');
  
  card.appendChild(ripple);
  
  setTimeout(() => ripple.remove(), 600);
}

/**
 * Floating animation for status dot
 */
function initStatusDotAnimation() {
  const statusDot = document.getElementById('statusDot');
  if (statusDot) {
    statusDot.addEventListener('click', () => {
      statusDot.style.animation = 'none';
      setTimeout(() => {
        statusDot.style.animation = 'float 2s ease-in-out infinite';
      }, 10);
    });
  }
}

/**
 * Typing animation for hero title (optional)
 */
function initTypingAnimation() {
  const title = document.querySelector('.hero-title');
  if (!title) return;

  const text = title.textContent;
  title.textContent = '';
  let index = 0;

  const type = () => {
    if (index < text.length) {
      title.textContent += text[index];
      index++;
      setTimeout(type, 50);
    }
  };

  // Start typing after page load
  setTimeout(type, 500);
}

/**
 * Add ripple effect helper
 */
function createRipple(event) {
  const btn = event.currentTarget;
  const ripple = document.createElement('span');
  
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = event.clientX - rect.left - size / 2;
  const y = event.clientY - rect.top - size / 2;

  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = x + 'px';
  ripple.style.top = y + 'px';
  ripple.classList.add('ripple');

  btn.appendChild(ripple);

  setTimeout(() => ripple.remove(), 600);
}

/**
 * Initialize all animations on page load
 */
document.addEventListener('DOMContentLoaded', () => {
  initScrollAnimations();
  initParallax();
  initNavLinks();
  initGestureCardEffects();
  initStatusDotAnimation();
  
  // Uncomment to enable typing animation
  // initTypingAnimation();

  // Add ripple effect to buttons
  const buttons = document.querySelectorAll('.start-btn, .nav-link');
  buttons.forEach((btn) => {
    btn.addEventListener('click', createRipple);
  });
});

/**
 * Re-observe elements when they're dynamically added
 */
function observeNewElements(selector) {
  const elements = document.querySelectorAll(selector);
  elements.forEach((el) => {
    if (!el.classList.contains('visible')) {
      observer.observe(el);
    }
  });
}
