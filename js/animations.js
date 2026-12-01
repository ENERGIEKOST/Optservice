// Анимации появления блоков и счётчиков

// Появление блоков .anim при прокрутке
// Каскад строго сверху вниз: блоки, попавшие в экран одновременно, сортируем
// по их реальному положению на странице, а не по порядку событий observer'а.
const ANIM_STAGGER = 90;   // шаг каскада между блоками, мс
const ANIM_MAX_STEPS = 8;  // ограничение, чтобы не копить долгие задержки

const animObserver = new IntersectionObserver((entries) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

    visible.forEach((entry, i) => {
        const delay = reduce ? 0 : Math.min(i, ANIM_MAX_STEPS) * ANIM_STAGGER;
        // Задержку запоминаем на элементе — счётчики внутри блока стартуют
        // после того, как блок полностью проявится
        entry.target.dataset.animDelay = String(delay);
        setTimeout(() => {
            entry.target.classList.add('in-view');
        }, delay);
        animObserver.unobserve(entry.target);
    });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.anim, .anim-left, .anim-right, .anim-scale').forEach(el => {
    animObserver.observe(el);
});

// При открытии по якорю показываем блоки, уже попавшие в экран
const revealInView = () => {
    document.querySelectorAll('.anim, .anim-left, .anim-right, .anim-scale').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
            // При переходе по якорю показываем сразу, без каскадной задержки
            el.dataset.animDelay = '0';
            el.classList.add('in-view');
            animObserver.unobserve(el);
        }
    });
};

if (window.location.hash) {
    window.addEventListener('load', () => {
        revealInView();
        requestAnimationFrame(revealInView);
        setTimeout(revealInView, 150);
    });
    window.addEventListener('hashchange', () => setTimeout(revealInView, 100));
}

// Счётчики чисел: короткая длительность снижает нагрузку на layout
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COUNTER_DURATION = 1100;

function animateCounter(el, delay = 0) {
    if (el.hasAttribute('data-static')) return;
    if (prefersReducedMotion) return;
    // Берём первый текстовый узел с числом
    const textNode = Array.from(el.childNodes).find(
        (n) => n.nodeType === Node.TEXT_NODE && /[\d,.]/.test(n.textContent)
    );
    if (!textNode) return;
    // Оригинал храним как есть (с пробелами до <span>), парсим — обрезанный
    const originalText = textNode.textContent;
    const trimmed = originalText.trim();
    const numMatch = trimmed.match(/[\d,.]+/);
    if (!numMatch) return;
    const numPart = numMatch[0];
    const numStr = numPart.replace(',', '.');
    const suffix = originalText.slice(originalText.indexOf(numPart) + numPart.length);
    const target = parseFloat(numStr);
    if (isNaN(target)) return;
    const isDecimal = numStr.includes('.');
    const duration = COUNTER_DURATION;
    let startTime = null;
    function update(now) {
        if (startTime === null) startTime = now;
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
    // Небольшая пауза, если блок ещё появляется (чтобы цифры не «прокрутились» скрытыми)
    setTimeout(() => requestAnimationFrame(update), delay);
}

const counterSelectors = '.hero-stat-num, .stat-card .num, .branch-stat .v, .branch-extra .v, .r-pop';
const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            // Если счётчик внутри появляющегося блока — ждём каскадную задержку
            // родителя и полное завершение его transition (0.5s), иначе цифры
            // начинают крутиться, пока блок ещё проявляется
            const animParent = entry.target.closest('.anim, .anim-left, .anim-right, .anim-scale');
            const parentDelay = animParent ? (parseInt(animParent.dataset.animDelay, 10) || 0) : 0;
            animateCounter(entry.target, animParent ? parentDelay + 500 : 0);
            counterObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.3 });

document.querySelectorAll(counterSelectors).forEach(el => counterObserver.observe(el));

// Счётчики в бейджах: data-count и data-suffix
function animateBadgeCount(el) {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 900;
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
