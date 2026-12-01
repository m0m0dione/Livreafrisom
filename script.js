document.addEventListener('DOMContentLoaded', () => {
  // ===== 1. THÈME SOMBRE / CLAIR =====
  const themeToggles = document.querySelectorAll('.theme-toggle');
  const savedTheme = localStorage.getItem('afrisom_theme') || 'dark';

  function applyTheme(theme) {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
      document.querySelectorAll('.icon-moon').forEach(el => el.style.display = 'none');
      document.querySelectorAll('.icon-sun').forEach(el => el.style.display = 'block');
    } else {
      document.body.classList.remove('light-theme');
      document.querySelectorAll('.icon-moon').forEach(el => el.style.display = 'block');
      document.querySelectorAll('.icon-sun').forEach(el => el.style.display = 'none');
    }
    localStorage.setItem('afrisom_theme', theme);
  }

  applyTheme(savedTheme);

  themeToggles.forEach(btn => {
    btn.addEventListener('click', () => {
      const isLight = document.body.classList.contains('light-theme');
      applyTheme(isLight ? 'dark' : 'light');
    });
  });

  // ===== 2. MENU MOBILE =====
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const closeMenuBtn = document.querySelector('.close-menu-btn');
  const navbar = document.querySelector('.navbar');

  mobileMenuBtn?.addEventListener('click', () => {
    navbar?.classList.add('active');
  });

  closeMenuBtn?.addEventListener('click', () => {
    navbar?.classList.remove('active');
  });

  navbar?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => navbar.classList.remove('active'));
  });

  // ===== 3. BOUTON RETOUR EN HAUT =====
  const scrollBtn = document.querySelector('.scroll-down');
  if (scrollBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        scrollBtn.style.opacity = '1';
        scrollBtn.style.pointerEvents = 'auto';
      } else {
        scrollBtn.style.opacity = '0';
        scrollBtn.style.pointerEvents = 'none';
      }
    });

    scrollBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
});