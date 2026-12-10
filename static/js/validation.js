const Validators = {
    required(value) {
        return value.trim() !== '' ? null : 'This field is required';
    },

    email(value) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(value.trim()) ? null : 'Enter a valid email address';
    },

    phone(value) {
        const re = /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{4,6}$/;
        return re.test(value.trim()) ? null : 'Enter a valid phone number';
    },

    minLength(min) {
        return (value) => value.trim().length >= min ? null : `Minimum ${min} characters required`;
    },

    maxLength(max) {
        return (value) => value.trim().length <= max ? null : `Maximum ${max} characters allowed`;
    },

    dateNotPast(value) {
        const selected = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return selected >= today ? null : 'Date cannot be in the past';
    }
};

function showError(input, message) {
    const formGroup = input.closest('.form-group');
    if (!formGroup) return;

    const errorEl = formGroup.querySelector('.form-error');
    input.classList.add('error');
    if (errorEl) errorEl.textContent = message;
}

function clearError(input) {
    const formGroup = input.closest('.form-group');
    if (!formGroup) return;

    const errorEl = formGroup.querySelector('.form-error');
    input.classList.remove('error');
    if (errorEl) errorEl.textContent = '';
}

function validateField(input) {
    const rules = [];
    const value = input.value;

    if (input.required) rules.push(Validators.required);
    if (input.type === 'email') rules.push(Validators.email);
    if (input.type === 'tel') rules.push(Validators.phone);
    if (input.type === 'date') rules.push(Validators.dateNotPast);
    if (input.hasAttribute('minlength')) rules.push(Validators.minLength(parseInt(input.minlength)));
    if (input.hasAttribute('maxlength')) rules.push(Validators.maxLength(parseInt(input.maxlength)));

    for (const rule of rules) {
        const error = rule(value);
        if (error) {
            showError(input, error);
            return false;
        }
    }

    clearError(input);
    return true;
}

function validateForm(form) {
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;

    inputs.forEach(input => {
        if (!validateField(input)) {
            isValid = false;
        }
    });

    return isValid;
}

function initFormValidation(formSelector) {
    const form = document.querySelector(formSelector);
    if (!form) return;

    const inputs = form.querySelectorAll('input, select, textarea');

    inputs.forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => {
            if (input.classList.contains('error')) {
                validateField(input);
            }
        });
    });

    form.addEventListener('submit', (e) => {
        if (!validateForm(form)) {
            e.preventDefault();
            const firstError = form.querySelector('.error');
            if (firstError) {
                firstError.focus();
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    });
}

function initContactForm() {
    initFormValidation('#contact-form');
}

function initTestRideForm() {
    initFormValidation('#test-ride-form');
    setMinDate();
}

function initLoginForm() {
    initFormValidation('#login-form');
}

function setMinDate() {
    const dateInput = document.getElementById('preferred_date');
    if (dateInput) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateInput.min = tomorrow.toISOString().split('T')[0];
    }
}

function initFAQ() {
    const faqQuestions = document.querySelectorAll('.faq-question');

    faqQuestions.forEach(btn => {
        btn.addEventListener('click', () => {
            const isExpanded = btn.getAttribute('aria-expanded') === 'true';
            const answerId = btn.getAttribute('aria-controls');
            const answer = document.getElementById(answerId);

            btn.setAttribute('aria-expanded', !isExpanded);
            
            if (answer) {
                if (isExpanded) {
                    answer.hidden = true;
                } else {
                    answer.hidden = false;
                }
            }
        });

        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                btn.click();
            }
        });
    });
}

function initAdminTableActions() {
    document.querySelectorAll('.status-select').forEach(select => {
        select.addEventListener('change', async (e) => {
            const bookingId = e.target.dataset.bookingId;
            const status = e.target.value;

            try {
                const res = await fetch(`/admin/booking/${bookingId}/status`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status })
                });
                const data = await res.json();
                if (!data.success) {
                    alert('Failed to update status');
                    e.target.value = e.target.dataset.originalValue;
                }
            } catch (err) {
                console.error(err);
                alert('Error updating status');
                e.target.value = e.target.dataset.originalValue;
            }
        });

        select.addEventListener('focus', () => {
            select.dataset.originalValue = select.value;
        });
    });

    document.querySelectorAll('.toggle-read').forEach(btn => {
        btn.addEventListener('click', async () => {
            const messageId = btn.dataset.id;
            const isRead = btn.dataset.read === 'true';

            try {
                const res = await fetch(`/admin/message/${messageId}/read`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ is_read: !isRead })
                });
                const data = await res.json();
                if (data.success) {
                    location.reload();
                }
            } catch (err) {
                console.error(err);
            }
        });
    });

    document.querySelectorAll('.delete-message').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Delete this message?')) return;
            const messageId = btn.dataset.id;

            try {
                const res = await fetch(`/admin/message/${messageId}`, { method: 'DELETE' });
                const data = await res.json();
                if (data.success) {
                    btn.closest('tr').remove();
                }
            } catch (err) {
                console.error(err);
            }
        });
    });

    document.querySelectorAll('.view-message').forEach(btn => {
        btn.addEventListener('click', () => {
            const messageId = btn.dataset.id;
            openMessageModal(messageId);
        });
    });
}

async function openMessageModal(messageId) {
    const modal = document.getElementById('message-modal');
    const content = document.getElementById('message-modal-content');

    try {
        const res = await fetch(`/admin/api/message/${messageId}`);
        const message = await res.json();

        content.innerHTML = `
            <div class="message-detail">
                <div class="detail-field full-width">
                    <span class="detail-label">Subject</span>
                    <span class="detail-value">${message.subject || 'General Inquiry'}</span>
                </div>
                <div class="detail-field">
                    <span class="detail-label">Name</span>
                    <span class="detail-value">${message.name}</span>
                </div>
                <div class="detail-field">
                    <span class="detail-label">Email</span>
                    <span class="detail-value">${message.email}</span>
                </div>
                <div class="detail-field">
                    <span class="detail-label">Phone</span>
                    <span class="detail-value">${message.phone || '-'}</span>
                </div>
                <div class="detail-field">
                    <span class="detail-label">Received</span>
                    <span class="detail-value">${new Date(message.created_at).toLocaleString()}</span>
                </div>
                <div class="detail-field">
                    <span class="detail-label">Status</span>
                    <span class="detail-value">
                        <span class="status-badge ${message.is_read ? 'status-read' : 'status-unread'}">
                            ${message.is_read ? 'Read' : 'Unread'}
                        </span>
                    </span>
                </div>
                <div class="detail-field full-width">
                    <span class="detail-label">Message</span>
                    <span class="detail-value" style="white-space: pre-wrap;">${message.message}</span>
                </div>
            </div>
        `;

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
    } catch (err) {
        console.error(err);
    }
}

window.Validators = Validators;
window.showError = showError;
window.clearError = clearError;
window.validateField = validateField;
window.validateForm = validateForm;
window.initFormValidation = initFormValidation;
window.initContactForm = initContactForm;
window.initTestRideForm = initTestRideForm;
window.initLoginForm = initLoginForm;
window.setMinDate = setMinDate;
window.initFAQ = initFAQ;
window.initAdminTableActions = initAdminTableActions;
window.openMessageModal = openMessageModal;