// scripts.js (ฉบับแก้ไข)
import { updateOrderSummary, showToast, updateCartUI } from './function.js';

document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements (เหมือนเดิม)
    const closeModalButton = document.getElementById('close-modal');
    const cancelOrderButton = document.getElementById('cancel-order');
    const addToOrderBtn = document.getElementById('add-to-order');
    const cartItemsDiv = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const checkoutButton = document.getElementById('checkout-button');
    const closePaymentSuccessModalButton = document.getElementById('close-payment');
    const categoryFilters = document.querySelectorAll('.category-filter');
    const coffeeItems = document.querySelectorAll('.coffee-item');
    const optionsModal = document.getElementById('options-modal');
    const selectedCoffeeName = document.getElementById('selected-coffee-name');
    const optionItems = document.querySelectorAll('.option-item');
    const temperatureOption = document.getElementById('temperature-option');
    const beansOption = document.getElementById('beans-option');
    const sweetnessOption = document.getElementById('sweetness-option');
    const shotOption = document.getElementById('shot-option');
    const paymentSuccessModal = document.getElementById('payment-success-modal');
    const paymentMethodModal = document.getElementById('payment-method-modal');
    const cancelPaymentButton = document.getElementById('cancel-payment');
    const closePaymentMethodButton = document.getElementById('close-payment-method');

    let currentCoffee = null;
    let currentOptions = {
        temperature: 'hot',
        beans: 'house',
        sweetness: 'normal',
        shot: '0'
    };
    let cart = [];

    // --- Category filter functionality --- (เหมือนเดิม)
    categoryFilters.forEach(filter => {
        filter.addEventListener('click', () => {
            categoryFilters.forEach(f => f.classList.remove('active'));
            filter.classList.add('active');
            const category = filter.getAttribute('data-category');
            coffeeItems.forEach(item => {
                item.style.display = (category === 'all' || item.getAttribute('data-category') === category) ? 'block' : 'none';
            });
        });
    });

    // --- Initial Product Stock Display Update --- (เหมือนเดิม)
    coffeeItems.forEach(item => {
        const stock = parseInt(item.getAttribute('data-stock'), 10);
        const name = item.getAttribute('data-name');
        if (isNaN(stock) || stock <= 0) {
            item.classList.add('out-of-stock');
            item.title = `${name} (สินค้าหมด)`;
            let stockBadge = item.querySelector('.stock-badge');
            if (!stockBadge) {
                stockBadge = document.createElement('span');
                stockBadge.className = 'stock-badge out-of-stock-badge';
                item.appendChild(stockBadge);
            }
            stockBadge.textContent = 'สินค้าหมด';
        } else {
            item.classList.remove('out-of-stock');
            const stockBadge = item.querySelector('.stock-badge.out-of-stock-badge');
            if (stockBadge) stockBadge.remove();
        }
    });

    // --- Coffee selection - Show modal --- (เหมือนเดิม)
    coffeeItems.forEach(item => {
        item.addEventListener('click', () => {
            const stock = parseInt(item.getAttribute('data-stock'), 10);
            const name = item.getAttribute('data-name');

            if (item.classList.contains('out-of-stock') || isNaN(stock) || stock <= 0) {
                showToast(`${name} สินค้าหมดสต็อกแล้วค่ะ`, 'error', 3000);
                return;
            }
            
            const cartColumnElement = document.getElementById('cart-column');
            if(cartColumnElement) {
                cartColumnElement.style.display = 'block';
                cartColumnElement.style.visibility = 'visible';
            }

            const id = item.getAttribute('data-id');
            const price = parseInt(item.getAttribute('data-price'));
            const category = item.getAttribute('data-category');
            const img = item.getAttribute('data-img');
            currentCoffee = { id, name, price, category, img, stock };

            currentOptions = {
                temperature: category === 'hot' ? 'hot' : (category === 'other' ? '' : 'cold'),
                beans: 'house', sweetness: 'normal', shot: '0'
            };

            const isOtherCategory = category === 'other';
            temperatureOption.style.display = isOtherCategory ? 'none' : 'block';
            beansOption.style.display = isOtherCategory ? 'none' : 'block';
            shotOption.style.display = isOtherCategory ? 'none' : 'block';
            sweetnessOption.style.display = isOtherCategory ? 'none' : 'block';

            optionItems.forEach(optItem => {
                const optionGroup = optItem.parentElement.getAttribute('data-option');
                const value = optItem.getAttribute('data-value');
                const isSelected = (optionGroup === 'temperature' && value === currentOptions.temperature) ||
                                   (optionGroup === 'beans' && value === currentOptions.beans) ||
                                   (optionGroup === 'sweetness' && value === currentOptions.sweetness) ||
                                   (optionGroup === 'shot' && value === currentOptions.shot);
                optItem.classList.toggle('selected', isSelected);
            });

            selectedCoffeeName.textContent = name;
            updateOrderSummary(currentCoffee, currentOptions);

            addToOrderBtn.disabled = currentCoffee.stock <= 0;
            addToOrderBtn.textContent = currentCoffee.stock <= 0 ? 'สินค้าหมด' : 'เพิ่มรายการ';

            coffeeItems.forEach(ci => ci.classList.remove('selected'));
            item.classList.add('selected');
            optionsModal.classList.add('active');
        });
    });

    // --- Options Modal close/cancel logic --- (เหมือนเดิม)
    const closeOptionsModalAndRefreshCartView = () => {
        optionsModal.classList.remove('active');
        if (currentCoffee) {
            const selectedItemVisual = document.querySelector(`.coffee-item[data-id="${currentCoffee.id}"]`);
            if (selectedItemVisual) selectedItemVisual.classList.remove('selected');
        }
        currentCoffee = null;
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
    };
    closeModalButton.addEventListener('click', closeOptionsModalAndRefreshCartView);
    cancelOrderButton.addEventListener('click', closeOptionsModalAndRefreshCartView);
    optionsModal.addEventListener('click', (e) => {
        if (e.target === optionsModal) {
            closeOptionsModalAndRefreshCartView();
        }
    });

    // --- Close payment success modal and clear cart --- (เหมือนเดิม)
    closePaymentSuccessModalButton.addEventListener('click', () => {
        paymentSuccessModal.classList.remove('active');
        cart = [];
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
    });

    // --- Option selection --- (เหมือนเดิม)
    optionItems.forEach(item => {
        item.addEventListener('click', () => {
            const option = item.parentElement.getAttribute('data-option');
            const value = item.getAttribute('data-value');
            item.parentElement.querySelectorAll('.option-item').forEach(sib => sib.classList.remove('selected'));
            item.classList.add('selected');
            currentOptions[option] = value;
            if (currentCoffee) updateOrderSummary(currentCoffee, currentOptions);
        });
    });

    // --- Add to order (cart) --- (เหมือนเดิม)
    addToOrderBtn.addEventListener('click', () => {
        if (!currentCoffee) {
            showToast('กรุณาเลือกสินค้าก่อน', 'error', 3000);
            return;
        }
        if (currentCoffee.stock <= 0) {
            showToast(`ขออภัย, ${currentCoffee.name} สินค้าหมดสต็อกแล้วค่ะ`, 'error', 3000);
            addToOrderBtn.disabled = true;
            addToOrderBtn.textContent = 'สินค้าหมด';
            return;
        }

        let extraPrice = 0;
        if (currentCoffee.category !== 'other') {
            if (currentOptions.temperature === 'cold') extraPrice += 10;
            if (currentOptions.temperature === 'blend') extraPrice += 15;
            if (currentOptions.shot === '1') extraPrice += 10;
            if (currentOptions.shot === '2') extraPrice += 20;
        }
        const pricePerUnitWithOptions = currentCoffee.price + extraPrice;

        const existingCartItemIndex = cart.findIndex(ci =>
            ci.coffee.id === currentCoffee.id &&
            JSON.stringify(ci.options) === JSON.stringify(currentOptions)
        );

        if (existingCartItemIndex > -1) {
            if (currentCoffee.stock < (cart[existingCartItemIndex].quantity + 1)) {
                showToast(`ขออภัย, ${currentCoffee.name} มีสินค้าในสต็อกไม่เพียงพอสำหรับเพิ่มอีก (เหลือ ${currentCoffee.stock} ชิ้น, ในตะกร้ามี ${cart[existingCartItemIndex].quantity} ชิ้นแล้ว)`, 'error', 5000);
                return;
            }
            cart[existingCartItemIndex].quantity += 1;
        } else {
            const orderItem = {
                coffee: { ...currentCoffee }, options: { ...currentOptions },
                quantity: 1, extraPrice: extraPrice,
                totalPrice: pricePerUnitWithOptions
            };
            cart.push(orderItem);
        }

        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
        closeOptionsModalAndRefreshCartView();
        showToast('เพิ่มรายการสำเร็จ!', 'success', 2000);
    });

    // --- Checkout - Show payment method modal --- (เหมือนเดิม)
    checkoutButton.addEventListener('click', () => {
        if (cart.length === 0) {
            showToast('ตะกร้าสินค้าว่างเปล่า', 'error', 3000);
            return;
        }
        const paymentMethodTotal = document.getElementById('payment-method-total');
        let total = cart.reduce((sum, item) => sum + (item.totalPrice * item.quantity), 0);
        paymentMethodTotal.textContent = total;
        paymentMethodModal.classList.add('active');
    });

    // --- Payment method selection --- (เหมือนเดิม)
    let selectedPaymentMethod = 'cash';
    const paymentOptions = document.querySelectorAll('.payment-option');
    const paymentRadios = document.querySelectorAll('input[name="payment-method"]');
    const promptpaySection = document.querySelector('.promptpay-section');
    const updatePaymentSelection = (method) => {
        selectedPaymentMethod = method;
        paymentOptions.forEach(option => option.classList.toggle('selected', option.getAttribute('data-method') === method));
        paymentRadios.forEach(radio => radio.checked = ((radio.id === 'cash-option' && method === 'cash') || (radio.id === 'promptpay-option' && method === 'promptpay')));
        if(promptpaySection) promptpaySection.style.display = method === 'promptpay' ? 'block' : 'none';
    };
    paymentOptions.forEach(option => option.addEventListener('click', () => updatePaymentSelection(option.getAttribute('data-method'))));
    paymentRadios.forEach(radio => radio.addEventListener('change', () => {
        if (radio.checked) updatePaymentSelection(radio.id === 'cash-option' ? 'cash' : 'promptpay');
    }));
    updatePaymentSelection('cash');

    // --- Cancel/Close Payment Method Modal --- (เหมือนเดิม)
    if(cancelPaymentButton) cancelPaymentButton.addEventListener('click', () => paymentMethodModal.classList.remove('active'));
    if(closePaymentMethodButton) closePaymentMethodButton.addEventListener('click', () => paymentMethodModal.classList.remove('active'));
    
    // --- Confirm payment and send to backend --- (*** เพิ่ม console.log ก่อนเรียก showToast ***)
    document.getElementById('confirm-payment').addEventListener('click', async () => {
        if (cart.length === 0) {
            showToast('ตะกร้าสินค้าว่างเปล่า ไม่สามารถดำเนินการต่อได้', 'error', 3000);
            return;
        }
        paymentMethodModal.classList.remove('active');

        const totalAmount = cart.reduce((sum, item) => sum + (item.totalPrice * item.quantity), 0);
        const orderPayload = {
            cart: cart.map(item => ({
                coffee: { id: item.coffee.id, name: item.coffee.name },
                options: item.options, quantity: item.quantity,
            })),
            paymentMethod: selectedPaymentMethod, total: totalAmount,
            timestamp: new Date().toISOString()
        };

        try {
            const response = await fetch('http://localhost:5000/api/order', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload)
            });
            const responseData = await response.json();
            if (!response.ok) {
                const error = new Error(responseData.message || `HTTP error! status: ${response.status}`);
                error.status = response.status; error.data = responseData; throw error;
            }

            console.log('✅ Order saved:', responseData);
            const paymentOrderDetails = document.getElementById('payment-order-details');
            const paymentTotalSpan = document.getElementById('payment-total');
            const paymentMethodDisplay = document.getElementById('payment-method-display');
            let orderDetailsHTML = '';
            cart.forEach(item => { /* ... (สร้าง HTML เหมือนเดิม) ... */
                let badgesHTML = '';
                if (item.coffee.category !== 'other') {
                    if (item.options.temperature) badgesHTML += `<span class="order-item-badge badge-temp">${item.options.temperature === 'hot' ? 'ร้อน' : 'เย็น'}</span>`;
                    if (item.options.beans) badgesHTML += `<span class="order-item-badge badge-bean">${item.options.beans}</span>`;
                    if (item.options.sweetness) badgesHTML += `<span class="order-item-badge badge-sweet">${item.options.sweetness}</span>`;
                    if (item.options.shot && item.options.shot !== '0') badgesHTML += `<span class="order-item-badge badge-shot">เพิ่ม ${item.options.shot} ช็อต</span>`;
                }
                orderDetailsHTML += `
                    <div class="order-item">
                        <div class="order-item-image"><img src="${item.coffee.img}" alt="${item.coffee.name}"></div>
                        <div class="order-item-details">
                            <div class="order-item-name">${item.coffee.name} (x${item.quantity})</div>
                            <div class="order-item-options">${badgesHTML || 'ไม่มีตัวเลือก'}</div>
                            <div class="order-item-price">${item.totalPrice * item.quantity} บาท</div>
                        </div>
                    </div>`;
            });
            if(paymentOrderDetails) paymentOrderDetails.innerHTML = orderDetailsHTML;
            if(paymentTotalSpan) paymentTotalSpan.textContent = totalAmount;
            if(paymentMethodDisplay) paymentMethodDisplay.textContent = selectedPaymentMethod === 'cash' ? 'เงินสด' : 'พร้อมเพย์';
            paymentSuccessModal.classList.add('active');

        } catch (err) {
            console.error('❌ Error submitting order:', err); // นี่คือบรรทัดที่ Console แสดงใน Screenshot (บรรทัด 271 ในรูปเดิม)
            console.log('[DEBUG scripts.js] Error object in catch:', JSON.stringify(err, Object.getOwnPropertyNames(err), 2)); // แสดงรายละเอียดของ err object

            let finalErrorMessageToShow = 'เกิดข้อผิดพลาดในการสั่งซื้อ';
            let finalDuration = 5000;

            if (err.data && err.data.message) {
                finalErrorMessageToShow = err.data.message;
            } else if (err.message && !String(err.message).toLowerCase().includes("http error")) {
                finalErrorMessageToShow = err.message;
            }


            if ((err.status === 400 || err.status === 409)) {
                 console.log('[DEBUG scripts.js] Error status is 400 or 409.');
                if (err.data && err.data.product_name) {
                    console.log('[DEBUG scripts.js] err.data.product_name found:', err.data.product_name);
                    finalErrorMessageToShow = `ขออภัย, สินค้า "${err.data.product_name}" อาจมีสต็อกไม่เพียงพอ กรุณาตรวจสอบตะกร้าและลองอีกครั้ง`;
                    finalDuration = 7000;
                } else {
                    console.log('[DEBUG scripts.js] err.data.product_name NOT found.');
                }
                updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
            } else {
                console.log('[DEBUG scripts.js] Error status is NOT 400 or 409. Status:', err.status);
            }
            
            console.log(`[DEBUG scripts.js] PRE-showToast: message="${finalErrorMessageToShow}", type="error", duration=${finalDuration}`);
            showToast(finalErrorMessageToShow, 'error', finalDuration);
        }
    });

    // Initial UI update
    updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
});