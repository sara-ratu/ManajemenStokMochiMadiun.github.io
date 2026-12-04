import './bootstrap';
import $ from 'jquery';
import select2 from 'select2';
import 'select2/dist/css/select2.css';

select2(window, $);

document.querySelectorAll('.products-app-shell').forEach((shell, index) => {
    const sidebar = shell.querySelector('.app-sidebar');

    if (!(sidebar instanceof HTMLElement) || document.querySelector('[data-sales-sidebar-toggle]')) {
        return;
    }

    const sidebarId = sidebar.id || `app-sidebar-${index + 1}`;
    sidebar.id = sidebarId;

    const visibilityButton = document.createElement('button');
    visibilityButton.type = 'button';
    visibilityButton.className = 'sidebar-visibility-toggle';
    visibilityButton.setAttribute('aria-controls', sidebarId);
    const visibilityButtonIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM9 5v14"/></svg>';
    visibilityButton.innerHTML = visibilityButtonIcon;
    const visibilityButtonLabel = document.createElement('span');
    visibilityButton.append(visibilityButtonLabel);

    const dashboardMain = shell.querySelector('.dashboard-main');
    const pageTopbar = shell.querySelector('.products-topbar');
    if (dashboardMain instanceof HTMLElement) {
        dashboardMain.prepend(visibilityButton);
    } else if (pageTopbar instanceof HTMLElement) {
        const toolbar = pageTopbar.querySelector('.sales-register-toolbar');
        const account = pageTopbar.querySelector('.products-account');
        if (toolbar instanceof HTMLElement) {
            toolbar.append(visibilityButton);
        } else if (account instanceof HTMLElement) {
            pageTopbar.insertBefore(visibilityButton, account);
        } else {
            pageTopbar.append(visibilityButton);
        }
    } else {
        const catalogTopbar = shell.previousElementSibling;
        const brand = catalogTopbar instanceof HTMLElement && catalogTopbar.classList.contains('catalog-topbar')
            ? catalogTopbar.querySelector('.catalog-brand')
            : null;
        if (brand instanceof HTMLElement) {
            brand.after(visibilityButton);
        }
    }

    const updateSidebar = (isExpanded) => {
        sidebar.hidden = !isExpanded;
        visibilityButton.setAttribute('aria-expanded', String(isExpanded));
        visibilityButton.setAttribute('aria-label', `${isExpanded ? 'Sembunyikan' : 'Tampilkan'} navigasi`);
        visibilityButton.title = `${isExpanded ? 'Sembunyikan' : 'Tampilkan'} navigasi`;
        visibilityButtonLabel.textContent = `${isExpanded ? 'Sembunyikan' : 'Tampilkan'} navigasi`;
    };

    let isExpanded = true;
    try {
        isExpanded = window.localStorage.getItem('app-sidebar-hidden') !== 'true';
    } catch (error) {
        console.warn('Preferensi sidebar tidak dapat dibaca dari penyimpanan browser.', error);
    }

    const setExpanded = (value) => {
        isExpanded = value;
        updateSidebar(isExpanded);

        try {
            window.localStorage.setItem('app-sidebar-hidden', String(!isExpanded));
        } catch (error) {
            console.warn('Preferensi sidebar tidak dapat disimpan di penyimpanan browser.', error);
        }
    };

    updateSidebar(isExpanded);
    visibilityButton.addEventListener('click', () => setExpanded(!isExpanded));
});

const receiptWidthControl = document.querySelector('[data-receipt-width]');
const receiptPrintButton = document.querySelector('[data-receipt-print]');

if (receiptWidthControl instanceof HTMLSelectElement) {
    const savedWidth = window.localStorage.getItem('receipt-paper-width');
    const initialWidth = savedWidth === '80' ? '80' : '58';

    receiptWidthControl.value = initialWidth;
    document.documentElement.dataset.receiptWidth = initialWidth;

    receiptWidthControl.addEventListener('change', () => {
        document.documentElement.dataset.receiptWidth = receiptWidthControl.value;
        window.localStorage.setItem('receipt-paper-width', receiptWidthControl.value);
    });
}

if (receiptPrintButton instanceof HTMLButtonElement) {
    receiptPrintButton.addEventListener('click', () => {
        window.print();
    });
}

document.querySelectorAll('[data-live-clock]').forEach((clock) => {
    const dateFormatter = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        timeZone: 'Asia/Jakarta',
        weekday: 'short',
        year: 'numeric',
    });
    const timeFormatter = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        hourCycle: 'h23',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
    });
    const dateLabel = document.createElement('span');
    const timeLabel = document.createElement('span');
    dateLabel.className = 'catalog-clock-date';
    timeLabel.className = 'catalog-clock-time';
    clock.classList.add('catalog-live-clock');
    clock.replaceChildren(dateLabel, timeLabel);

    const updateClock = () => {
        const now = new Date();
        const date = dateFormatter.format(now);
        const time = `${timeFormatter.format(now).replace(':', '.')} WIB`;

        dateLabel.textContent = date;
        timeLabel.textContent = time;
        clock.setAttribute('aria-label', `${date}, pukul ${time}`);
        clock.dateTime = now.toISOString();
    };

    updateClock();
    window.setInterval(updateClock, 1000);
});

document.querySelectorAll('[data-sales-sidebar-toggle]').forEach((toggle) => {
    const sidebar = document.getElementById(toggle.getAttribute('aria-controls'));
    const page = toggle.closest('body');

    if (!(sidebar instanceof HTMLElement) || !(page instanceof HTMLElement)) {
        return;
    }

    const updateToggleState = (isVisible) => {
        toggle.setAttribute('aria-expanded', String(isVisible));
        toggle.classList.toggle('is-visible', isVisible);
    };

    toggle.addEventListener('click', () => {
        const isVisible = page.classList.toggle('sales-sidebar-visible');
        updateToggleState(isVisible);
    });

    document.addEventListener('keydown', (event) => {
        const isShortcut = (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 's';

        if (!isShortcut) {
            return;
        }

        event.preventDefault();
        const isVisible = page.classList.toggle('sales-sidebar-visible');
        updateToggleState(isVisible);
    });
});

document.querySelectorAll('[data-password-toggle]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
        const password = document.querySelector('#password');
        const isVisible = password.type === 'text';

        password.type = isVisible ? 'password' : 'text';
        toggle.setAttribute('aria-pressed', String(!isVisible));
        toggle.setAttribute('aria-label', isVisible ? 'Tampilkan password' : 'Sembunyikan password');
    });
});

document.querySelectorAll('[data-stock-product-select]').forEach((select) => {
    const dialog = select.closest('[data-product-dialog]');

    if (!(select instanceof HTMLSelectElement) || !(dialog instanceof HTMLDialogElement)) {
        return;
    }

    $(select).select2({
        dropdownParent: $(dialog),
        language: {
            noResults: () => 'Produk tidak ditemukan',
        },
        placeholder: 'Pilih produk',
        width: '100%',
    }).on('select2:open', () => {
        dialog.querySelector('.select2-search__field')?.setAttribute('placeholder', 'Ketik nama produk...');
    });
});

document.querySelectorAll('[data-sales-checkout]').forEach((checkout) => {
    const cart = checkout.closest('.sales-cart-panel')?.querySelector('[data-sale-cart]');
    const totalOutput = checkout.querySelector('[data-cart-total]');
    const countOutput = checkout.querySelector('[data-cart-count]');
    const emptyNotice = cart?.querySelector('[data-cart-empty]');
    const paidInput = checkout.querySelector('[data-amount-paid]');
    const changeOutput = checkout.querySelector('[data-change-amount]');
    const submitButton = checkout.querySelector('[data-submit-sale]');
    const clearButton = checkout.closest('.sales-cart-panel')?.querySelector('[data-clear-sale-cart]');
    const paymentMethod = checkout.querySelector('#sales-payment-method');

    if (!(cart instanceof HTMLElement) || !(paidInput instanceof HTMLInputElement)) {
        return;
    }

    const products = new Map();
    document.querySelectorAll('[data-add-sale-product]').forEach((button) => {
        if (!(button instanceof HTMLButtonElement)) {
            return;
        }

        products.set(button.dataset.productId, {
            id: button.dataset.productId,
            name: button.dataset.productName,
            price: Number(button.dataset.productPrice),
            stock: Number(button.dataset.productStock),
        });
    });

    const items = new Map();
    const formatPrice = (amount) => `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;

    const renderCart = (resetPaid = false) => {
        const values = Array.from(items.values());
        const total = values.reduce((sum, item) => sum + item.price * item.quantity, 0);

        cart.querySelectorAll('.sales-cart-item').forEach((item) => item.remove());
        if (emptyNotice) {
            emptyNotice.hidden = values.length > 0;
        }

        values.forEach((item, index) => {
            const row = document.createElement('article');
            row.className = 'sales-cart-item';
            row.innerHTML = `<div class="sales-cart-item-info"><strong></strong><span></span></div><div class="sales-cart-item-controls"><button type="button" aria-label="Kurangi jumlah">−</button><span></span><button type="button" aria-label="Tambah jumlah">+</button><button type="button" class="sales-cart-remove" aria-label="Hapus produk dari keranjang">×</button></div><strong class="sales-cart-item-subtotal"></strong>`;
            row.querySelector('.sales-cart-item-info strong').textContent = item.name;
            row.querySelector('.sales-cart-item-info span').textContent = formatPrice(item.price);
            row.querySelector('.sales-cart-item-controls span').textContent = item.quantity;
            row.querySelector('.sales-cart-item-subtotal').textContent = formatPrice(item.price * item.quantity);

            const [decreaseButton, increaseButton, removeButton] = row.querySelectorAll('button');
            decreaseButton.disabled = item.quantity <= 1;
            increaseButton.disabled = item.quantity >= item.stock;
            decreaseButton.addEventListener('click', () => {
                item.quantity -= 1;
                renderCart();
            });
            increaseButton.addEventListener('click', () => {
                if (item.quantity < item.stock) {
                    item.quantity += 1;
                    renderCart();
                }
            });
            removeButton.addEventListener('click', () => {
                items.delete(item.id);
                renderCart();
            });

            const idInput = document.createElement('input');
            idInput.type = 'hidden';
            idInput.name = `items[${index}][id_produk]`;
            idInput.value = item.id;
            const quantityInput = document.createElement('input');
            quantityInput.type = 'hidden';
            quantityInput.name = `items[${index}][jumlah]`;
            quantityInput.value = item.quantity;
            row.append(idInput, quantityInput);
            cart.append(row);
        });

        if (totalOutput) {
            totalOutput.textContent = formatPrice(total);
        }
        if (countOutput) {
            countOutput.textContent = values.reduce((sum, item) => sum + item.quantity, 0);
        }
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = values.length === 0 || total > 2147483647;
        }
        if (clearButton instanceof HTMLButtonElement) {
            clearButton.disabled = values.length === 0;
        }

        if (resetPaid || paymentMethod?.value !== 'Tunai' || Number(paidInput.value) < total) {
            paidInput.value = String(total);
        }
        updateChange();
    };

    const updateChange = () => {
        const total = Array.from(items.values()).reduce((sum, item) => sum + item.price * item.quantity, 0);
        const paid = Number(paidInput.value || 0);
        const change = Math.max(paid - total, 0);
        if (changeOutput) {
            changeOutput.textContent = formatPrice(change);
        }
        if (submitButton instanceof HTMLButtonElement) {
            submitButton.disabled = items.size === 0 || total > 2147483647 || paid < total;
        }
    };

    document.querySelectorAll('[data-add-sale-product]').forEach((button) => {
        button.addEventListener('click', () => {
            const product = products.get(button.dataset.productId);
            if (!product || product.stock < 1) {
                return;
            }

            const item = items.get(product.id) ?? { ...product, quantity: 0 };
            if (item.quantity < item.stock) {
                item.quantity += 1;
                items.set(item.id, item);
                renderCart(true);
            }
        });
    });

    clearButton?.addEventListener('click', () => {
        items.clear();
        renderCart(true);
    });

    paidInput.addEventListener('input', updateChange);
    paymentMethod?.addEventListener('change', () => renderCart(true));

    const initialItems = JSON.parse(cart.dataset.initialItems || '[]');
    if (Array.isArray(initialItems)) {
        initialItems.forEach((initialItem) => {
            const id = String(initialItem.id_produk ?? '');
            const product = products.get(id);
            const quantity = Number(initialItem.jumlah);
            if (product && Number.isInteger(quantity) && quantity > 0 && quantity <= product.stock) {
                items.set(id, { ...product, quantity });
            }
        });
    }

    renderCart();
});

document.querySelectorAll('[data-delete-dialog]').forEach((dialog) => {
    if (!(dialog instanceof HTMLDialogElement)) {
        return;
    }

    let pendingForm = null;
    const confirmButton = dialog.querySelector('[data-confirm-delete-action]');
    const title = dialog.querySelector('#delete-confirm-title');
    const message = dialog.querySelector('#delete-confirm-message');
    const defaultTitle = title?.textContent ?? '';
    const defaultMessage = message?.textContent ?? '';

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    dialog.querySelectorAll('[data-close-delete-dialog]').forEach((button) => {
        button.addEventListener('click', () => dialog.close());
    });

    dialog.addEventListener('close', () => {
        pendingForm = null;
    });

    document.querySelectorAll('[data-confirm-delete]').forEach((form) => {
        form.addEventListener('submit', (event) => {
            if (form.dataset.confirmed !== 'true') {
                event.preventDefault();
                pendingForm = form;
                if (title) {
                    title.textContent = form.dataset.confirmDeleteTitle || defaultTitle;
                }
                if (message) {
                    message.textContent = form.dataset.confirmDeleteMessage || defaultMessage;
                }
                dialog.showModal();
            } else {
                delete form.dataset.confirmed;
            }
        });
    });

    confirmButton?.addEventListener('click', () => {
        if (pendingForm instanceof HTMLFormElement) {
            const form = pendingForm;
            pendingForm = null;
            form.dataset.confirmed = 'true';
            form.requestSubmit();
        }

        dialog.close();
    });
});

document.querySelectorAll('[data-employee-save-confirm-dialog]').forEach((dialog) => {
    if (!(dialog instanceof HTMLDialogElement)) {
        return;
    }

    let pendingForm = null;
    const confirmButton = dialog.querySelector('[data-confirm-employee-update-action]');

    dialog.querySelectorAll('[data-close-employee-save-confirm]').forEach((button) => {
        button.addEventListener('click', () => dialog.close());
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    dialog.addEventListener('close', () => {
        pendingForm = null;
    });

    document.querySelectorAll('[data-confirm-employee-update]').forEach((form) => {
        form.addEventListener('submit', (event) => {
            if (form.dataset.confirmed === 'true') {
                delete form.dataset.confirmed;
                return;
            }

            event.preventDefault();
            pendingForm = form;
            dialog.showModal();
        });
    });

    confirmButton?.addEventListener('click', () => {
        if (pendingForm instanceof HTMLFormElement) {
            const form = pendingForm;
            pendingForm = null;
            form.dataset.confirmed = 'true';
            form.requestSubmit();
        }

        dialog.close();
    });
});

document.querySelectorAll('[data-product-save-confirm-dialog]').forEach((dialog) => {
    if (!(dialog instanceof HTMLDialogElement)) {
        return;
    }

    let pendingForm = null;
    const confirmButton = dialog.querySelector('[data-confirm-product-update-action]');

    dialog.querySelectorAll('[data-close-product-save-confirm]').forEach((button) => {
        button.addEventListener('click', () => dialog.close());
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    dialog.addEventListener('close', () => {
        pendingForm = null;
    });

    document.querySelectorAll('[data-confirm-product-update]').forEach((form) => {
        form.addEventListener('submit', (event) => {
            if (form.dataset.confirmed === 'true') {
                delete form.dataset.confirmed;
                return;
            }

            event.preventDefault();
            pendingForm = form;
            dialog.showModal();
        });
    });

    confirmButton?.addEventListener('click', () => {
        if (pendingForm instanceof HTMLFormElement) {
            const form = pendingForm;
            pendingForm = null;
            form.dataset.confirmed = 'true';
            form.requestSubmit();
        }

        dialog.close();
    });
});

document.querySelectorAll('[data-product-dialog]').forEach((dialog) => {
    if (!(dialog instanceof HTMLDialogElement)) {
        return;
    }

    const openButton = document.querySelector(`[data-open-product-dialog="${dialog.id}"]`);
    openButton?.addEventListener('click', () => {
        dialog.showModal();
        const productSelect = dialog.querySelector('[data-stock-product-select]');
        if (productSelect instanceof HTMLSelectElement) {
            $(productSelect).next('.select2').find('.select2-selection').trigger('focus');
        } else {
            dialog.querySelector('input:not([type="hidden"])')?.focus();
        }
    });

    dialog.querySelectorAll('[data-close-product-dialog]').forEach((button) => {
        button.addEventListener('click', () => dialog.close());
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
            dialog.close();
        }
    });

    if (dialog.hasAttribute('data-open-on-load')) {
        dialog.showModal();
        dialog.querySelector('.form-field-error')?.scrollIntoView({ block: 'nearest' });
    }
});

document.querySelectorAll('[data-customer-order-form]').forEach((form) => {
    const itemInputs = form.querySelector('[data-customer-order-items]');
    const totalOutput = form.querySelector('[data-customer-order-total]');
    const submitButton = form.querySelector('[data-customer-order-submit]');
    const quantities = Array.from(form.querySelectorAll('[data-customer-product-quantity]'));

    if (!(itemInputs instanceof HTMLElement) || !(submitButton instanceof HTMLButtonElement)) {
        return;
    }

    const formatPrice = (amount) => `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
    const renderOrder = () => {
        itemInputs.replaceChildren();
        let total = 0;
        let itemCount = 0;

        quantities.forEach((input) => {
            if (!(input instanceof HTMLInputElement)) {
                return;
            }

            const quantity = Number(input.value);
            if (!Number.isInteger(quantity) || quantity <= 0) {
                return;
            }

            itemCount += 1;
            total += quantity * Number(input.dataset.productPrice);

            const id = document.createElement('input');
            id.type = 'hidden';
            id.name = `items[${itemCount - 1}][id_produk]`;
            id.value = input.dataset.productId;

            const amount = document.createElement('input');
            amount.type = 'hidden';
            amount.name = `items[${itemCount - 1}][jumlah]`;
            amount.value = String(quantity);
            itemInputs.append(id, amount);
        });

        if (totalOutput) {
            totalOutput.textContent = formatPrice(total);
        }
        submitButton.disabled = itemCount === 0;
    };

    quantities.forEach((input) => input.addEventListener('input', renderOrder));
    renderOrder();
});

document.querySelectorAll('[data-customer-order-status]').forEach((statusCard) => {
    const statusUrl = statusCard.dataset.statusUrl;
    const statusLabel = statusCard.querySelector('[data-status-label]');
    const statusHeading = statusCard.querySelector('[data-status-heading]');
    const statusMessage = statusCard.querySelector('[data-status-message]');
    const nextSteps = statusCard.querySelector('[data-customer-order-next-steps]');
    const completedUrl = statusCard.dataset.completedUrl;
    const messages = {
        Pending: 'Bayar langsung kepada kasir. Status pesanan ini diperbarui otomatis setelah pembayaran dikonfirmasi.',
        Batal: 'Pesanan dibatalkan oleh kasir. Silakan hubungi kasir jika perlu.',
        Selesai: 'Pembayaran dikonfirmasi. Mengalihkan ke menu pesanan...',
    };
    const headings = {
        Pending: 'Pesanan berhasil dikirim',
        Batal: 'Pesanan dibatalkan',
        Selesai: 'Pesanan selesai',
    };

    if (!statusUrl || !(statusLabel instanceof HTMLElement) || !(statusMessage instanceof HTMLElement)) {
        return;
    }

    const updateStatus = async () => {
        const response = await fetch(statusUrl, { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Pembaruan status pesanan gagal (${response.status}).`);
        }

        const order = await response.json();
        statusLabel.textContent = order.status === 'Pending' ? 'Menunggu' : order.status;
        statusLabel.className = `customer-order-status-pill customer-order-status-${order.status.toLocaleLowerCase('id-ID')}`;
        if (statusHeading instanceof HTMLElement) {
            statusHeading.textContent = headings[order.status] ?? 'Status pesanan diperbarui';
        }
        statusMessage.textContent = messages[order.status] ?? 'Status pesanan diperbarui.';
        if (nextSteps instanceof HTMLElement) {
            nextSteps.hidden = order.status !== 'Pending';
        }

        if (order.status === 'Selesai') {
            window.clearInterval(statusPoll);
            if (completedUrl) {
                window.setTimeout(() => window.location.assign(completedUrl), 2000);
            }
        } else if (order.status === 'Batal') {
            window.clearInterval(statusPoll);
        }
    };

    const statusPoll = window.setInterval(() => {
        updateStatus().catch((error) => console.error(error));
    }, 8000);

    if (statusLabel.textContent.trim() === 'Selesai') {
        window.clearInterval(statusPoll);
        if (completedUrl) {
            window.setTimeout(() => window.location.assign(completedUrl), 2000);
        }
    } else if (statusLabel.textContent.trim() === 'Batal') {
        window.clearInterval(statusPoll);
    }
});

document.querySelectorAll('[data-cashier-order-poll]').forEach((queue) => {
    const notificationsUrl = queue.dataset.notificationsUrl;
    const alert = queue.querySelector('[data-new-order-alert]');
    const refreshButton = queue.querySelector('[data-refresh-order-queue]');
    let latestOrderId = Number(queue.dataset.latestOrderId ?? 0);

    if (!notificationsUrl || !(alert instanceof HTMLElement)) {
        return;
    }

    refreshButton?.addEventListener('click', () => window.location.reload());

    const pollOrders = async () => {
        const response = await fetch(notificationsUrl, { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Pemeriksaan order baru gagal (${response.status}).`);
        }

        const result = await response.json();
        queue.querySelectorAll('[data-pending-count]').forEach((count) => {
            count.textContent = new Intl.NumberFormat('id-ID').format(result.pending_count);
        });

        if (result.latest_order_id > latestOrderId) {
            latestOrderId = result.latest_order_id;
            alert.hidden = false;
        }
    };

    window.setInterval(() => {
        pollOrders().catch((error) => console.error(error));
    }, 8000);
});

document.querySelectorAll('[data-shift-request-notification]').forEach((notification) => {
    const notificationsUrl = notification.dataset.shiftRequestNotification;

    if (!notificationsUrl || !(notification instanceof HTMLAnchorElement)) {
        return;
    }

    const updateShiftRequestCount = async () => {
        const response = await fetch(notificationsUrl, { headers: { Accept: 'application/json' }, cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Pemeriksaan pengajuan shift gagal (${response.status}).`);
        }

        const result = await response.json();
        const pendingCount = Number(result.pending_count);
        if (!Number.isInteger(pendingCount) || pendingCount < 0) {
            throw new Error('Jumlah pengajuan shift dari server tidak valid.');
        }

        document.querySelectorAll('[data-pending-shift-count]').forEach((count) => {
            count.textContent = new Intl.NumberFormat('id-ID').format(pendingCount);
            if (count instanceof HTMLElement) {
                count.hidden = pendingCount === 0;
            }
        });
        notification.setAttribute('aria-label', `${pendingCount} pengajuan shift menunggu persetujuan`);
    };

    window.setInterval(() => {
        updateShiftRequestCount().catch((error) => console.error(error));
    }, 8000);
});
