/**
 * ============================================================
 *  ОПТСЕРВИС — модуль: партнёры и каталоги (partners.js)
 * ------------------------------------------------------------
 *  - Раскрытие списка партнёров («Посмотреть всех»)
 *  - Кнопки скачивания каталогов (атрибут data-file)
 *  - Скрытие карточек с битыми изображениями
 * ============================================================
 */

// ===== РАСКРЫТИЕ СПИСКА ПАРТНЁРОВ («Посмотреть всех») =====
// Кнопка #showAllPartners переключает видимость карточек
// с классом .hidden-partner и прокручивает страницу к ним.
const showAllBtn = document.getElementById('showAllPartners');
const partnersSectionTitle = document.getElementById('partners-title');

if (showAllBtn) {
    let isExpanded = false;
    const showAllText = showAllBtn.querySelector('.show-all-text');
    const showAllIcon = showAllBtn.querySelector('.show-all-icon');
    const hiddenPartners = document.querySelectorAll('.hidden-partner');

    const togglePartners = () => {
        if (!isExpanded) {
            isExpanded = true;
            showAllBtn.setAttribute('aria-expanded', 'true');
            showAllText.textContent = 'Скрыть партнёров';
            showAllIcon.style.transform = 'rotate(45deg)';

            hiddenPartners.forEach((el, index) => {
                el.classList.remove('hiding');
                el.classList.add('revealed');
                el.style.animationDelay = `${index * 40}ms`;
            });

            setTimeout(() => {
                const firstHidden = document.querySelector('.hidden-partner:not(.img-broken)');
                if (firstHidden) {
                    firstHidden.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }, 100);

        } else {
            isExpanded = false;
            showAllBtn.setAttribute('aria-expanded', 'false');
            showAllText.textContent = 'Посмотреть всех партнёров';
            showAllIcon.style.transform = 'rotate(0deg)';

            hiddenPartners.forEach((el) => {
                el.style.animationDelay = '0ms';
                el.classList.remove('revealed');
                el.classList.add('hiding');
            });

            setTimeout(() => {
                hiddenPartners.forEach((el) => {
                    el.classList.remove('hiding');
                });

                if (partnersSectionTitle) {
                    partnersSectionTitle.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 400);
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

// ===== КНОПКИ СКАЧИВАНИЯ КАТАЛОГОВ =====
// Ссылки на каталоги (Яндекс.Диск и т.п.) хранятся в data/catalogs.json —
// их удобно менять без правки кода. Ключ — имя файла логотипа
// (например "parmalat.png"), значение — ссылка на каталог.
// Пустая строка или заглушка «ССЫЛКА_НА_ЯНДЕКС...» — кнопка не показывается.
// Дополнительно поддерживается старый способ: атрибут data-file у карточки.
async function initCatalogButtons() {
    let catalogLinks = {};

    // Загружаем JSON со ссылками (на сервере; при открытии file:// просто пропустим)
    try {
        const response = await fetch('data/catalogs.json');
        if (response.ok) {
            const data = await response.json();
            // Ключи вида "_comment" игнорируем
            Object.keys(data).forEach(key => {
                if (!key.startsWith('_') && typeof data[key] === 'string') {
                    catalogLinks[key] = data[key].trim();
                }
            });
        }
    } catch (e) {
        // JSON недоступен (например, страница открыта как file://) —
        // работают только атрибуты data-file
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
        // Пропускаем кнопку "Посмотреть всех партнеров"
        if (card.id === 'showAllPartners') return;

        // Приоритет: JSON по имени файла логотипа, затем атрибут data-file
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

// ===== ЗАГЛУШКА ДЛЯ КАРТОЧЕК БЕЗ ЛОГОТИПА =====
// Если файл логотипа отсутствует (404), вместо «сломанной картинки»
// показывается аккуратная текстовая заглушка с названием партнёра.
// Карточка партнёра при этом остаётся на месте.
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
    // Если картинка уже не загрузилась к моменту запуска скрипта
    if (img.complete && img.naturalWidth === 0) showPlaceholder();
});
