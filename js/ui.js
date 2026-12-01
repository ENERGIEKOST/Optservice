// Базовый интерфейс: скролл, меню, шапка, cookie, карта, карусель

// Общий обработчик скролла (один requestAnimationFrame на кадр)
const scrollProgress = document.getElementById('scrollProgress');
const header = document.querySelector('header');
const heroContent = document.querySelector('.hero-content');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let scrollTicking = false;
function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
        const scrollY = window.scrollY;

        // Прогресс-бар прокрутки: только transform — без пересчёта layout
        if (scrollProgress) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = docHeight > 0 ? Math.min(scrollY / docHeight, 1) : 0;
            scrollProgress.style.transform = 'scaleX(' + ratio + ')';
        }

        // Состояние шапки
        if (header) {
            header.classList.toggle('scrolled', scrollY > 10);
        }

        // Параллакс hero (отключён при prefers-reduced-motion)
        if (!reduceMotion && heroContent && scrollY < window.innerHeight) {
            const offset = scrollY * 0.3;
            heroContent.style.transform = `translateY(-${offset}px)`;
            heroContent.style.opacity = Math.max(0, 1 - scrollY / (window.innerHeight * 0.8));
        }

        scrollTicking = false;
    });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll, { passive: true });
onScroll();

// Мобильное меню
const burger = document.getElementById('burger');
const mobileNav = document.getElementById('mobileNav');
const mobileNavClose = document.getElementById('mobileNavClose');
if (burger && mobileNav) {
    const closeMobileNav = () => {
        burger.classList.remove('active');
        burger.setAttribute('aria-label', 'Открыть меню');
        mobileNav.classList.remove('open');
        mobileNav.setAttribute('aria-hidden', 'true');
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('menu-open');
    };

    const openMobileNav = () => {
        // Бургер остаётся поверх панели и работает как крестик
        burger.classList.add('active');
        burger.setAttribute('aria-label', 'Закрыть меню');
        mobileNav.classList.add('open');
        mobileNav.setAttribute('aria-hidden', 'false');
        burger.setAttribute('aria-expanded', 'true');
        document.body.classList.add('menu-open');
    };

    burger.addEventListener('click', () => {
        if (mobileNav.classList.contains('open')) {
            closeMobileNav();
        } else {
            openMobileNav();
        }
    });

    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', closeMobileNav);
    }

    document.querySelectorAll('.mobile-nav a').forEach(link => {
        link.addEventListener('click', closeMobileNav);
    });

    // Закрытие по клику на пустую область панели (вне ссылок и кнопок)
    mobileNav.addEventListener('click', (e) => {
        if (e.target === mobileNav) closeMobileNav();
    });

    // Закрытие по Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMobileNav();
    });

    // На десктопе закрываем панель, чтобы не блокировалась прокрутка
    window.addEventListener('resize', () => {
        if (window.innerWidth > 1024 && mobileNav.classList.contains('open')) {
            closeMobileNav();
        }
    });
}

// Активный пункт меню
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('nav a, .mobile-nav a[href^="#"]');
let currentActive = null;

function setActiveLink(id) {
    if (currentActive === id) return;
    currentActive = id;
    navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + id);
    });
}

const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            setActiveLink(entry.target.getAttribute('id'));
        }
    });
}, { threshold: [0.1, 0.3, 0.5], rootMargin: '-80px 0px -50% 0px' });
sections.forEach(s => sectionObserver.observe(s));

// Актуальный год в подвале
const yearEl = document.getElementById('copyrightYear');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Плавающие мессенджеры
const floatMessengers = document.getElementById('floatMessengers');
if (floatMessengers) {
    setTimeout(() => {
        floatMessengers.classList.add('show');
    }, 800);
}

// Cookie: согласие в localStorage, класс .cookie-accepted ставится в <head>
function acceptCookies() {
    try { localStorage.setItem('cookieAccepted', '1'); } catch (e) { /* приватный режим */ }
    document.documentElement.classList.add('cookie-accepted');
}

// Яндекс.Карта: iframe грузится только по клику
const mapFacade = document.getElementById('mapFacade');
const mapFacadeBtn = document.getElementById('mapFacadeBtn');
if (mapFacade) {
    const loadMap = () => {
        if (mapFacade.dataset.loading) return;
        mapFacade.dataset.loading = '1';
        const iframe = document.createElement('iframe');
        iframe.src = mapFacade.getAttribute('data-map-src');
        iframe.title = 'Карта: офис ОПТСЕРВИС в Ростове-на-Дону, ул. Таганрогская, 181';
        iframe.width = '100%';
        iframe.height = '100%';
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('loading', 'lazy');
        iframe.style.position = 'relative';
        mapFacade.replaceWith(iframe);
    };
    // Открываем карту по тапу в любом месте заглушки — зона нажатия
    // размером со всю карту, а не только маленькая кнопка.
    mapFacade.addEventListener('click', loadMap);
    if (mapFacadeBtn) {
        mapFacadeBtn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                loadMap();
            }
        });
    }
}

// Панель мессенджеров: клик вне закрывает
const floatToggle = document.getElementById('floatToggle');
const floatPanel = document.getElementById('floatPanel');
if (floatToggle && floatPanel) {
    floatToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        const isOpen = floatPanel.classList.contains('open');
        floatPanel.classList.toggle('open');
        floatToggle.classList.toggle('open');
        floatToggle.setAttribute('aria-expanded', String(!isOpen));
    });
    document.addEventListener('click', function (e) {
        if (floatPanel.classList.contains('open') && !e.target.closest('.float-messengers')) {
            floatPanel.classList.remove('open');
            floatToggle.classList.remove('open');
            floatToggle.setAttribute('aria-expanded', 'false');
        }
    });
}

// Карусель каналов сбыта: стрелки листают по одной карточке
const channelsCarousel = document.querySelector('[data-channels]');
if (channelsCarousel) {
    const track = channelsCarousel.querySelector('[data-channels-track]');
    const prevBtn = channelsCarousel.querySelector('[data-channels-prev]');
    const nextBtn = channelsCarousel.querySelector('[data-channels-next]');

    if (track && prevBtn && nextBtn) {
        const getStep = () => {
            const card = track.querySelector('.channel-card');
            if (!card) return track.clientWidth;
            const gap = parseFloat(getComputedStyle(track).columnGap) || 20;
            return card.getBoundingClientRect().width + gap;
        };

        // У трека есть горизонтальные padding (запас под тени карточек).
        // Из-за scroll-snap браузер в начале может оставить scrollLeft
        // равным этому отступу, поэтому «Назад» не гасла у самого начала.
        const startOffset = (parseFloat(getComputedStyle(track).paddingLeft) || 0) + 1;

        const updateArrows = () => {
            const maxScroll = track.scrollWidth - track.clientWidth - 1;
            prevBtn.disabled = track.scrollLeft <= startOffset;
            nextBtn.disabled = track.scrollLeft >= maxScroll;
        };

        prevBtn.addEventListener('click', () => {
            track.scrollBy({ left: -getStep(), behavior: 'smooth' });
        });
        nextBtn.addEventListener('click', () => {
            track.scrollBy({ left: getStep(), behavior: 'smooth' });
        });
        track.addEventListener('scroll', updateArrows, { passive: true });
        window.addEventListener('resize', updateArrows);
        updateArrows();
    }
}

// После загрузки включаем плавный скролл (снимаем .no-smooth)
window.addEventListener('load', () => {
    requestAnimationFrame(() => {
        document.documentElement.classList.remove('no-smooth');
    });
});
