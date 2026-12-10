function initAdmin() {
    initSidebar();
    initSidebarToggle();
    initTableSearch();
    initModalClose();
}

function initSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 1024) {
                closeSidebar();
            }
        });
    });

    overlay.addEventListener('click', closeSidebar);
}

function initSidebarToggle() {
    const toggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('admin-sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (!toggle || !sidebar) return;

    toggle.addEventListener('click', () => {
        const isOpen = sidebar.classList.toggle('open');
        toggle.setAttribute('aria-expanded', isOpen);
        if (overlay) overlay.classList.toggle('open', isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
    });
}

function closeSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const toggle = document.getElementById('sidebar-toggle');
    const overlay = document.querySelector('.sidebar-overlay');

    if (sidebar) sidebar.classList.remove('open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
}

function initTableSearch() {
    const searchInputs = document.querySelectorAll('.filter-input[type="search"]');

    searchInputs.forEach(input => {
        const table = input.closest('.admin-page')?.querySelector('.admin-table');
        if (!table) return;

        const rows = table.querySelectorAll('tbody tr');

        input.addEventListener('input', () => {
            const query = input.value.toLowerCase().trim();

            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(query) ? '' : 'none';
            });
        });
    });

    const statusFilters = document.querySelectorAll('.filter-select');
    statusFilters.forEach(select => {
        const table = select.closest('.admin-page')?.querySelector('.admin-table');
        if (!table) return;

        const rows = table.querySelectorAll('tbody tr');

        select.addEventListener('change', () => {
            const filter = select.value;

            rows.forEach(row => {
                if (!filter || row.dataset.status === filter) {
                    row.style.display = '';
                } else {
                    row.style.display = 'none';
                }
            });
        });
    });
}

function initModalClose() {
    document.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
        el.addEventListener('click', (e) => {
            if (e.target === el || el.classList.contains('modal-close')) {
                const modal = el.closest('.modal');
                if (modal) {
                    modal.hidden = true;
                    document.body.style.overflow = '';
                    
                    const frame = modal.querySelector('iframe');
                    if (frame) frame.src = '';
                }
            }
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal:not([hidden])').forEach(modal => {
                modal.hidden = true;
                document.body.style.overflow = '';
                const frame = modal.querySelector('iframe');
                if (frame) frame.src = '';
            });
        }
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
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.body.classList.contains('admin-body')) {
        initAdmin();
        initAdminTableActions();
    }
});

window.initAdmin = initAdmin;
window.initAdminTableActions = initAdminTableActions;
window.closeSidebar = closeSidebar;