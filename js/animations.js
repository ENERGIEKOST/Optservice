/**
 * ============================================================
 *  ОПТСЕРВИС — модуль: анимации (animations.js)
 * ------------------------------------------------------------
 *  - Появление блоков при прокрутке (.anim, .anim-left, ...)
 *  - Анимация счётчиков чисел
 * ============================================================
 */

// ===== АНИМАЦИЯ ПОЯВЛЕНИЯ БЛОКОВ ПРИ ПРОКРУТКЕ =====
// Блоки с классами .anim, .anim-left, .anim-right, .anim-scale
// получают класс .in-view, когда попадают в область видимости.
const animObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
            setTimeout(() => {
                entry.target.classList.add('in-view');
            }, i * 100);
            animObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.anim, .anim-left, .anim-right, .anim-scale').forEach(el => {
    animObserver.observe(el);
});

// ===== АНИМАЦИЯ СЧЁТЧИКОВ ЧИСЕЛ =====
// Число плавно «накручивается» при появлении элемента
// в области видимости. Элементы с data-static не анимируются.
function animateCounter(el) {
    if (el.hasAttribute('data-static')) return;
    // Ищем первый ТЕКСТОВЫЙ узел с числом — вложенную разметку
    // (например <span>человек</span> в .r-pop) не трогаем.
    const textNode = Array.from(el.childNodes).find(
        (n) => n.nodeType === Node.TEXT_NODE && /[\d,.]/.test(n.textContent)
    );
    if (!textNode) return;
    const originalText = textNode.textContent.trim();
    const numMatch = originalText.match(/[\d,.]+/);
    if (!numMatch) return;
    const numPart = numMatch[0];
    const numStr = numPart.replace(',', '.');
    const suffix = originalText.slice(originalText.indexOf(numPart) + numPart.length);
    const target = parseFloat(numStr);
    if (isNaN(target)) return;
    const isDecimal = numStr.includes('.');
    const duration = 2500;
    const startTime = performance.now();
    function update(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = target * eased;
        let display;
        if (isDecimal) {
            display = current.toFixed(1).replace('.', ',');
        } else {
            display = Math.round(current).toString();
        }
        textNode.textContent = display + suffix;
        if (progress < 1) requestAnimationFrame(update);
        else textNode.textContent = originalText;
    }
    requestAnimationFrame(update);
}

const counterSelectors = '.hero-stat-num, .stat-card .num, .branch-stat .v, .branch-extra .v, .r-pop';
const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.3 });

document.querySelectorAll(counterSelectors).forEach(el => counterObserver.observe(el));

// ===== АНИМАЦИЯ СЧЁТЧИКОВ В БЕЙДЖАХ =====
// Значение берётся из data-count, суффикс — из data-suffix.
function animateBadgeCount(el) {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 1500;
    const startTime = performance.now();
    function update(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * target);
        el.textContent = current + suffix;
        if (progress < 1) requestAnimationFrame(update);
        else el.textContent = target + suffix;
    }
    requestAnimationFrame(update);
}

const badgeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateBadgeCount(entry.target);
            badgeObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.lk-count[data-count]').forEach(el => badgeObserver.observe(el));
