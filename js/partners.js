// Партнёры: раскрытие списка, каталоги, заглушки логотипов

// Раскрытие/скрытие партнёров с анимацией высоты сетки
const showAllBtn = document.getElementById('showAllPartners');

if (showAllBtn) {
    const partnersGrid = showAllBtn.closest('.partners-grid');
    const showAllText = showAllBtn.querySelector('.show-all-text');
    const showAllIcon = showAllBtn.querySelector('.show-all-icon');
    const hiddenPartners = Array.from(document.querySelectorAll('.hidden-partner'));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const GRID_DURATION = 420;    // должно совпадать с transition height в CSS (0.4s)
    const CARD_DURATION = 310;    // transition opacity/transform в CSS (0.3s)
    const EXPAND_STAGGER = 16;    // задержка появления каждой следующей карточки
    const EXPAND_MAX_DELAY = 320;
    const COLLAPSE_STAGGER = 4;
    const COLLAPSE_MAX_DELAY = 80;

    let isExpanded = false;
    let isAnimating = false;

    const clearDelays = () => {
        hiddenPartners.forEach(el => { el.style.transitionDelay = ''; });
    };

    // Фиксируем высоту сетки перед анимацией
    const lockHeight = () => {
        if (!partnersGrid) return;
        partnersGrid.style.height = partnersGrid.offsetHeight + 'px';
        partnersGrid.style.overflow = 'hidden';
    };

    const unlockHeight = () => {
        if (!partnersGrid) return;
        partnersGrid.style.height = '';
        partnersGrid.style.overflow = '';
    };

    // Реальная высота сетки без визуального скачка
    const measureHeight = () => {
        if (!partnersGrid) return 0;
        const prevHeight = partnersGrid.style.height;
        const prevTransition = partnersGrid.style.transition;

        partnersGrid.style.transition = 'none';
        partnersGrid.style.height = 'auto';
        const height = partnersGrid.offsetHeight;
        partnersGrid.style.height = prevHeight;
        void partnersGrid.offsetHeight; // фиксируем возврат высоты
        partnersGrid.style.transition = prevTransition;

        return height;
    };

    // Отключаем scroll-anchoring и smooth на время анимации
    const setNativeAnchoring = (enabled) => {
        const root = document.documentElement;
        root.style.overflowAnchor = enabled ? '' : 'none';
        root.style.scrollBehavior = enabled ? '' : 'auto';
    };

    // Компенсируем прокрутку при изменении высоты сетки
    const followGridHeight = (duration) => {
        if (!partnersGrid) return;
        let lastHeight = partnersGrid.getBoundingClientRect().height;
        const startTime = performance.now();

        const step = () => {
            const height = partnersGrid.getBoundingClientRect().height;
            const delta = height - lastHeight;
            lastHeight = height;

            if (Math.abs(delta) > 0.5) {
                // Мгновенная прокрутка (scroll-behavior: auto)
                window.scrollTo(0, window.scrollY + delta);
            }

            if (performance.now() - startTime < duration) {
                requestAnimationFrame(step);
            }
        };

        requestAnimationFrame(step);
    };

    const expand = () => {
        isExpanded = true;
        showAllBtn.setAttribute('aria-expanded', 'true');
        showAllText.textContent = 'Скрыть партнёров';
        showAllIcon.style.transform = 'rotate(45deg)';

        if (reduceMotion || !partnersGrid) {
            hiddenPartners.forEach(el => el.classList.add('is-visible', 'is-revealed'));
            isAnimating = false;
            return;
        }

        setNativeAnchoring(false);
        lockHeight();

        // Показываем карточки прозрачными
        hiddenPartners.forEach((el, i) => {
            el.style.transitionDelay = `${Math.min(i * EXPAND_STAGGER, EXPAND_MAX_DELAY)}ms`;
            el.classList.add('is-visible');
        });
        void partnersGrid.offsetHeight; // принудительный reflow перед анимацией

        const targetHeight = measureHeight();

        requestAnimationFrame(() => {
            hiddenPartners.forEach(el => el.classList.add('is-revealed'));
            // Растягиваем сетку до новой высоты
            partnersGrid.style.height = targetHeight + 'px';
        });

        // Ждём появления последней карточки
        setTimeout(() => {
            clearDelays();
            unlockHeight();
            setNativeAnchoring(true);
            isAnimating = false;
        }, EXPAND_MAX_DELAY + CARD_DURATION + 80);
    };

    const collapse = () => {
        isExpanded = false;
        showAllBtn.setAttribute('aria-expanded', 'false');
        showAllText.textContent = 'Посмотреть всех партнёров';
        showAllIcon.style.transform = 'rotate(0deg)';

        if (reduceMotion || !partnersGrid) {
            hiddenPartners.forEach(el => el.classList.remove('is-visible', 'is-revealed'));
            isAnimating = false;
            return;
        }

        setNativeAnchoring(false);
        lockHeight();

        // Плавно скрываем карточки
        hiddenPartners.forEach((el, i) => {
            el.style.transitionDelay = `${Math.min(i * COLLAPSE_STAGGER, COLLAPSE_MAX_DELAY)}ms`;
            el.classList.remove('is-revealed');
        });

        setTimeout(() => {
            clearDelays();
            hiddenPartners.forEach(el => el.classList.remove('is-visible'));

            // Замер уменьшенной высоты
            const targetHeight = measureHeight();

            // Сжатие в следующем кадре, чтобы transition сработал
            requestAnimationFrame(() => {
                // Удерживаем контент ниже на месте
                followGridHeight(GRID_DURATION + 140);
                partnersGrid.style.height = targetHeight + 'px';
            });

            setTimeout(() => {
                unlockHeight();
                setNativeAnchoring(true);
                isAnimating = false;
            }, GRID_DURATION + 140);
        }, COLLAPSE_MAX_DELAY + CARD_DURATION + 40);
    };

    const togglePartners = () => {
        if (isAnimating) return;
        isAnimating = true;

        if (!isExpanded) {
            expand();
        } else {
            collapse();
        }
    };

    showAllBtn.addEventListener('click', togglePartners);
    showAllBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            togglePartners();
        }
    });
}

// Каталоги из data/catalogs.json (ключ — имя файла логотипа), fallback — data-file
async function initCatalogButtons() {
    let catalogLinks = {};

    // Загружаем JSON; при file:// просто пропускаем
    try {
        const response = await fetch('data/catalogs.json');
        if (response.ok) {
            const data = await response.json();
            // Служебные ключи _* игнорируем
            Object.keys(data).forEach(key => {
                if (!key.startsWith('_') && typeof data[key] === 'string') {
                    catalogLinks[key] = data[key].trim();
                }
            });
        }
    } catch (e) {
        // JSON недоступен — работают только data-file
    }

    const addCatalogButton = (card, url) => {
        if (card.querySelector('.catalog-badge')) return;

        card.style.cursor = 'pointer';
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');

        const badge = document.createElement('div');
        badge.className = 'catalog-badge';
        badge.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Скачать PDF
        `;
        card.appendChild(badge);

        const openCatalog = () => window.open(url, '_blank', 'noopener');
        card.addEventListener('click', openCatalog);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openCatalog();
            }
        });
    };

    document.querySelectorAll('.partner-logo-card').forEach(card => {
        // Пропускаем кнопку «Показать всех»
        if (card.id === 'showAllPartners') return;

        // Приоритет: JSON, затем data-file
        let url = '';
        const img = card.querySelector('img');
        if (img) {
            const fileName = (img.getAttribute('src') || '').split('/').pop().trim();
            if (fileName && catalogLinks[fileName]) url = catalogLinks[fileName];
        }
        if (!url) url = (card.getAttribute('data-file') || '').trim();

        // Заглушки пропускаем
        if (url && !url.startsWith('ССЫЛКА_НА_ЯНДЕКС')) {
            addCatalogButton(card, url);
        }
    });
}

initCatalogButtons();

// Заглушка вместо битого логотипа
document.querySelectorAll('.partner-logo-card img, .lk-card img').forEach(img => {
    const showPlaceholder = () => {
        const card = img.closest('.partner-logo-card, .lk-card');
        if (!card || card.querySelector('.logo-placeholder')) return;
        card.classList.add('img-broken');
        img.style.display = 'none';
        const ph = document.createElement('div');
        ph.className = 'logo-placeholder';
        ph.textContent = img.alt || 'Партнёр';
        img.parentNode.insertBefore(ph, img.nextSibling);
    };
    img.addEventListener('error', showPlaceholder);
    // Картинка уже не загрузилась
    if (img.complete && img.naturalWidth === 0) showPlaceholder();
});
