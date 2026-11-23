/**
 * ============================================================
 *  ОПТСЕРВИС — модуль: форма заявки (form.js)
 * ------------------------------------------------------------
 *  - Валидация и отправка формы заявки (FormSubmit)
 *  - Маска телефона +7 (XXX) XXX-XX-XX
 * ============================================================
 */

const form = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');
const formErrorBanner = document.getElementById('formErrorBanner');

function validateField(field, errorId, validator) {
    const errorEl = document.getElementById(errorId);
    const isValid = validator(field.value.trim());
    if (!isValid) {
        field.classList.add('error');
        errorEl.classList.add('show');
    } else {
        field.classList.remove('error');
        errorEl.classList.remove('show');
    }
    return isValid;
}

if (form && formSuccess && formErrorBanner) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        formErrorBanner.classList.remove('show');
        let valid = true;

        const nameField = document.getElementById('f-name');
        if (!validateField(nameField, 'err-name', v => v.length >= 2)) valid = false;

        const phoneField = document.getElementById('f-phone');
        if (!validateField(phoneField, 'err-phone', v => {
            const cleaned = v.replace(/\D/g, '');
            return cleaned.length >= 10 && cleaned.length <= 15;
        })) valid = false;

        const emailField = document.getElementById('f-email');
        const emailVal = emailField.value.trim();
        if (emailVal && !validateField(emailField, 'err-email', v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) valid = false;

        const consentBox = document.getElementById('f-consent');
        const consentLabel = consentBox.closest('.consent-label');
        const consentErr = document.getElementById('err-consent');
        if (!consentBox.checked) {
            consentLabel.classList.add('consent-error');
            consentErr.classList.add('show');
            valid = false;
        } else {
            consentLabel.classList.remove('consent-error');
            consentErr.classList.remove('show');
        }

        if (valid) {
            const btn = form.querySelector('.form-btn');
            const originalText = btn.textContent;
            btn.textContent = 'Отправляем...';
            btn.disabled = true;

            const formData = new FormData(form);
            formData.append('_subject', 'Новая заявка с сайта ОПТСЕРВИС');
            formData.append('_template', 'table');

            try {
                const response = await fetch('https://formsubmit.co/3100347@mail.ru', {
                    method: 'POST',
                    headers: { 'Accept': 'application/json' },
                    body: formData
                });
                if (response.ok) {
                    formSuccess.classList.add('show');
                    form.style.display = 'none';
                    setTimeout(() => {
                        formSuccess.classList.remove('show');
                        form.style.display = '';
                        form.reset();
                    }, 5000);
                } else {
                    throw new Error('Submit failed');
                }
            } catch (err) {
                formErrorBanner.textContent = 'Не удалось отправить заявку. Позвоните нам: +7 (863) 310-08-47';
                formErrorBanner.classList.add('show');
            }
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });

    // ===== СБРОС ОШИБКИ ЧЕКБОКСА СОГЛАСИЯ =====
    document.getElementById('f-consent').addEventListener('change', function () {
        const label = this.closest('.consent-label');
        const err = document.getElementById('err-consent');
        if (this.checked) {
            label.classList.remove('consent-error');
            err.classList.remove('show');
        }
    });

    // ===== ВАЛИДАЦИЯ ПОЛЕЙ ПРИ ПОТЕРЕ ФОКУСА =====
    ['f-name', 'f-phone', 'f-email'].forEach(id => {
        const field = document.getElementById(id);
        field.addEventListener('blur', () => {
            if (id === 'f-name') {
                if (field.value.trim() && field.value.trim().length < 2) {
                    field.classList.add('error');
                    document.getElementById('err-name').classList.add('show');
                } else {
                    field.classList.remove('error');
                    document.getElementById('err-name').classList.remove('show');
                }
            }
            if (id === 'f-phone') {
                const cleaned = field.value.replace(/\D/g, '');
                if (field.value.trim() && (cleaned.length < 10 || cleaned.length > 15)) {
                    field.classList.add('error');
                    document.getElementById('err-phone').classList.add('show');
                } else if (field.value.trim()) {
                    field.classList.remove('error');
                    document.getElementById('err-phone').classList.remove('show');
                }
            }
            if (id === 'f-email') {
                const val = field.value.trim();
                if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                    field.classList.add('error');
                    document.getElementById('err-email').classList.add('show');
                } else {
                    field.classList.remove('error');
                    document.getElementById('err-email').classList.remove('show');
                }
            }
        });
    });
}

// ===== МАСКА ТЕЛЕФОНА: +7 (XXX) XXX-XX-XX =====
const phoneInput = document.getElementById('f-phone');
if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.startsWith('8')) val = '7' + val.slice(1);
        if (!val.startsWith('7') && val.length > 0) val = '7' + val;
        val = val.substring(0, 11);
        let formatted = '';
        if (val.length > 0) formatted = '+7';
        if (val.length > 1) formatted += ' (' + val.substring(1, 4);
        if (val.length >= 4) formatted += ') ' + val.substring(4, 7);
        if (val.length >= 7) formatted += '-' + val.substring(7, 9);
        if (val.length >= 9) formatted += '-' + val.substring(9, 11);
        e.target.value = formatted;
    });
}
