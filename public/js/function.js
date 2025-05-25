// function.js (ยืนยันว่าใช้เวอร์ชันนี้ ที่มี console.log ด้านใน)

export function updateOrderSummary(coffee, options) {
    const orderSummaryText = document.getElementById('order-summary-text');
    const totalPriceSpan = document.getElementById('total-price');

    if (!coffee || !orderSummaryText || !totalPriceSpan) {
        console.error("Missing elements for order summary update.");
        return;
    }

    let extraPrice = 0;
    if (coffee.category !== 'other') {
        if (options.temperature === 'cold') extraPrice += 10;
        if (options.temperature === 'blend') extraPrice += 15;
        if (options.shot === '1') extraPrice += 10;
        if (options.shot === '2') extraPrice += 20;
    }

    let summary = `${coffee.name}`;
    if (coffee.category !== 'other') {
        let tempLabel = '';
        switch (options.temperature) {
            case 'hot': tempLabel = 'ร้อน'; break;
            case 'cold': tempLabel = 'เย็น'; break;
            case 'blend': tempLabel = 'ปั่น'; break;
        }
        let beansLabel = '';
        switch (options.beans) {
            case 'house': beansLabel = 'เมล็ดประจำร้าน'; break;
            case 'arabica': beansLabel = 'เมล็ดคั่วเข้ม'; break;
            case 'robusta': beansLabel = 'เมล็ดคั่วกลาง'; break;
            case 'blend': beansLabel = 'เมล็ดคั่วอ่อน'; break;
        }
        let sweetnessLabel = '';
        switch (options.sweetness) {
            case 'normal': sweetnessLabel = 'หวานปกติ'; break;
            case 'less': sweetnessLabel = 'หวานน้อย'; break;
            case 'more': sweetnessLabel = 'หวานมาก'; break;
            case 'none': sweetnessLabel = 'ไม่หวาน'; break;
        }
        let shotLabel = '';
        if (options.shot === '1') shotLabel = 'เพิ่ม 1 ช็อต';
        if (options.shot === '2') shotLabel = 'เพิ่ม 2 ช็อต';
        
        let optionDetails = [tempLabel, beansLabel, sweetnessLabel, shotLabel].filter(Boolean).join(', ');
        if (optionDetails) {
            summary += ` (${optionDetails})`;
        }
    }
    orderSummaryText.textContent = summary;
    totalPriceSpan.textContent = coffee.price + extraPrice;
}

export function showToast(message, type = 'success', duration = 3000) {
    console.log('[showToast] Called with:', message, type, duration); // For debugging
    let toast = document.getElementById('toast');
    if (!toast) {
        console.error('Toast element #toast not found!');
        return;
    }

    toast.textContent = message;
    toast.className = 'toast show'; // Reset classes and add show
    if (type === 'error') {
        toast.classList.add('error');
    } else {
        toast.classList.remove('error');
    }

    if (toast.timeoutId) {
        clearTimeout(toast.timeoutId);
    }

    toast.timeoutId = setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

export function updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal) {
    const cartColumn = document.getElementById('cart-column');

    if (!cartItemsDiv || !checkoutButton || !cartTotal || !cartColumn) {
        console.error("Missing elements for cart UI update.");
        return;
    }

    cartItemsDiv.innerHTML = '';

    if (cart.length === 0) {
        cartItemsDiv.innerHTML = '<div class="empty-cart">ไม่มีรายการในตะกร้า</div>';
        checkoutButton.disabled = true;
        checkoutButton.classList.add('disabled');
        cartTotal.textContent = '0';
        cartColumn.style.display = 'none';
        cartColumn.style.visibility = 'hidden';
        return;
    }

    checkoutButton.disabled = false;
    checkoutButton.classList.remove('disabled');
    cartColumn.style.display = 'block';
    cartColumn.style.visibility = 'visible';

    let grandTotal = 0;

    cart.forEach((item, index) => {
        const itemSubtotal = item.totalPrice * item.quantity;
        grandTotal += itemSubtotal;

        const cartItemDiv = document.createElement('div');
        cartItemDiv.className = 'cart-item';

        let optionsText = '';
        if (item.coffee.category !== 'other') {
            // ... (logic สร้าง optionsText เหมือนเดิม)
            let tempText = '';
            switch (item.options.temperature) {
                case 'hot': tempText = 'ร้อน'; break;
                case 'cold': tempText = 'เย็น'; break;
                case 'blend': tempText = 'ปั่น'; break;
            }
            let beansText = '';
            switch (item.options.beans) {
                case 'house': beansText = 'เมล็ดประจำร้าน'; break;
                case 'arabica': beansText = 'เมล็ดคั่วเข้ม'; break;
                case 'robusta': beansText = 'เมล็ดคั่วกลาง'; break;
                case 'blend': beansText = 'เมล็ดคั่วอ่อน'; break;
            }
            let sweetnessText = '';
            switch (item.options.sweetness) {
                case 'normal': sweetnessText = 'หวานปกติ'; break;
                case 'less': sweetnessText = 'หวานน้อย'; break;
                case 'more': sweetnessText = 'หวานมาก'; break;
                case 'none': sweetnessText = 'ไม่หวาน'; break;
            }
            let shotText = '';
            if (item.options.shot === '1') shotText = 'เพิ่ม 1 ช็อต';
            if (item.options.shot === '2') shotText = 'เพิ่ม 2 ช็อต';
            
            optionsText = [tempText, beansText, sweetnessText, shotText].filter(Boolean).join(', ');
        }

        cartItemDiv.innerHTML = `
            <div class="cart-item-image">
                <img src="${item.coffee.img}" alt="${item.coffee.name}">
            </div>
            <div class="cart-item-details">
                <div class="cart-item-name">${item.coffee.name} (x${item.quantity})</div>
                <div class="cart-item-options">${optionsText || 'ไม่มีตัวเลือก'}</div>
            </div>
            <div class="cart-item-price">${itemSubtotal} บาท</div>
            <button class="remove-item" data-index="${index}" aria-label="ลบรายการนี้">×</button>
        `;
        cartItemsDiv.appendChild(cartItemDiv);
    });

    cartTotal.textContent = grandTotal;

    const removeButtons = cartItemsDiv.querySelectorAll('.remove-item');
    removeButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const indexToRemove = parseInt(e.target.getAttribute('data-index'));
            if (!isNaN(indexToRemove) && indexToRemove >= 0 && indexToRemove < cart.length) {
                cart.splice(indexToRemove, 1);
                updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
                showToast('ลบรายการสำเร็จ!');
            }
        });
    });
}