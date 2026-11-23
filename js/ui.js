/**
 * ============================================================
 *  ОПТСЕРВИС — модуль: базовый интерфейс (ui.js)
 * ------------------------------------------------------------
 *  - Прогресс-бар прокрутки страницы
 *  - Мобильное меню (бургер)
 *  - Состояние шапки при прокрутке
 *  - Параллакс hero-блока
 *  - Подсветка активного пункта меню
 *  - Актуальный год в подвале
 *  - Плавающие кнопки мессенджеров
 *  - Баннер о cookies
 * ============================================================
 */

// ===== ОБРАБОТЧИКИ СКРОЛЛА (ОДИН requestAnimationFrame) =====
// Все три обработчика объединены: браузер выполняет не три,
// а одну функцию на кадр — скролл становится заметно плавнее.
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

        // Прогресс-бар прокрутки
        if (scrollProgress) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;
            scrollProgress.style.width = pct + '%';
        }

        // Состояние шапки
        if (header) {
            header.classList.toggle('scrolled', scrollY > 10);
        }

        // Параллакс hero-блока (отключается при prefers-reduced-motion)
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

// ===== МОБИЛЬНОЕ МЕНЮ (БУРГЕР) =====
const burger = document.getElementById('burger');
const mobileNav = document.getElementById('mobileNav');
if (burger && mobileNav) {
    const closeMobileNav = () => {
        burger.classList.remove('active');
        mobileNav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
    };

    burger.addEventListener('click', () => {
        const isOpen = burger.classList.toggle('active');
        mobileNav.classList.toggle('open');
        burger.setAttribute('aria-expanded', String(isOpen));
    });

    document.querySelectorAll('.mobile-nav a').forEach(link => {
        link.addEventListener('click', closeMobileNav);
    });

    // Закрытие по клику вне шапки и по Escape
    document.addEventListener('click', (e) => {
        if (mobileNav.classList.contains('open') && !e.target.closest('header')) {
            closeMobileNav();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMobileNav();
    });
}

// ===== ПОДСВЕТКА АКТИВНОГО ПУНКТА МЕНЮ =====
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

// ===== АКТУАЛЬНЫЙ ГОД В ПОДВАЛЕ =====
const yearEl = document.getElementById('copyrightYear');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ===== ПЛАВАЮЩИЕ КНОПКИ МЕССЕНЖЕРОВ: ПОЯВЛЕНИЕ =====
const floatMessengers = document.getElementById('floatMessengers');
if (floatMessengers) {
    setTimeout(() => {
        floatMessengers.classList.add('show');
    }, 800);
}

// ===== БАННЕР О COOKIES =====
// Согласие сохраняется в localStorage (cookieAccepted).
// Ошибки localStorage перехватываются (приватный режим браузера).
let cookieAccepted = false;
try { cookieAccepted = localStorage.getItem('cookieAccepted'); } catch (e) { /* приватный режим */ }
if (!cookieAccepted) {
    const cookieBanner = document.getElementById('cookieBanner');
    if (cookieBanner) {
        setTimeout(() => cookieBanner.classList.add('show'), 1500);
    }
}

function acceptCookies() {
    try { localStorage.setItem('cookieAccepted', '1'); } catch (e) { /* приватный режим */ }
    const cookieBanner = document.getElementById('cookieBanner');
    if (cookieBanner) cookieBanner.classList.remove('show');
}

// ===== ЗАГЛУШКА ЯНДЕКС.КАРТЫ: ГРУЗИТСЯ ТОЛЬКО ПО КЛИКУ =====
// Тяжёлый iframe карты подключается к странице только когда
// пользователь сам нажал «Показать карту» — первая загрузка быстрa.
const mapFacade = document.getElementById('mapFacade');
const mapFacadeBtn = document.getElementById('mapFacadeBtn');
if (mapFacade && mapFacadeBtn) {
    mapFacadeBtn.addEventListener('click', () => {
        const iframe = document.createElement('iframe');
        iframe.src = mapFacade.getAttribute('data-map-src');
        iframe.title = 'Карта: офис ОПТСЕРВИС в Ростове-на-Дону, ул. Таганрогская, 181, корп. 11';
        iframe.width = '100%';
        iframe.height = '100%';
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute('allowfullscreen', 'true');
        iframe.setAttribute('loading', 'lazy');
        iframe.style.position = 'relative';
        mapFacade.replaceWith(iframe);
    });
}

// ===== РАСКРЫВАЮЩАЯСЯ ПАНЕЛЬ МЕССЕНДЖЕРОВ =====
// Клик вне панели закрывает её.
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
