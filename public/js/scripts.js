// scripts.js (ฉบับแก้ไข)

// -----------------------------------------------------------------------------
// 1. IMPORTS และ INITIALIZATION
// -----------------------------------------------------------------------------
import { updateOrderSummary, showToast, updateCartUI } from './function.js';

document.addEventListener("DOMContentLoaded", () => {
    // โค้ดทั้งหมดจะเริ่มทำงานหลังจากที่ HTML โหลดเสร็จสมบูรณ์

    // -----------------------------------------------------------------------------
    // 2. DOM ELEMENT REFERENCES
    // -----------------------------------------------------------------------------
    // ส่วนนี้เป็นการประกาศตัวแปรเพื่ออ้างอิงไปยัง Element ต่างๆ ในหน้า HTML
    // ทำให้การเข้าถึงและจัดการ Element เหล่านี้ใน JavaScript ทำได้ง่ายขึ้น

    // Modal ตัวเลือกสินค้า
    const optionsModal = document.getElementById('options-modal');
    const selectedCoffeeName = document.getElementById('selected-coffee-name');
    const closeModalButton = document.getElementById('close-modal');
    const cancelOrderButton = document.getElementById('cancel-order');
    const addToOrderBtn = document.getElementById('add-to-order');

    // ส่วนแสดงตัวเลือกใน Modal (อุณหภูมิ, เมล็ด, ความหวาน, ช็อต)
    const optionItems = document.querySelectorAll('.option-item');
    const temperatureOption = document.getElementById('temperature-option');
    const beansOption = document.getElementById('beans-option');
    const sweetnessOption = document.getElementById('sweetness-option');
    const shotOption = document.getElementById('shot-option');

    // ตะกร้าสินค้า
    const cartItemsDiv = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const checkoutButton = document.getElementById('checkout-button');

    // Modal ช่องทางการชำระเงิน
    const paymentMethodModal = document.getElementById('payment-method-modal');
    const cancelPaymentButton = document.getElementById('cancel-payment');
    const closePaymentMethodButton = document.getElementById('close-payment-method');
    const paymentOptions = document.querySelectorAll('.payment-option');
    const paymentRadios = document.querySelectorAll('input[name="payment-method"]');
    const promptpaySection = document.querySelector('.promptpay-section');
    const confirmPaymentButton = document.getElementById('confirm-payment');

    // Modal ชำระเงินสำเร็จ
    const paymentSuccessModal = document.getElementById('payment-success-modal');
    const closePaymentSuccessModalButton = document.getElementById('close-payment');

    // ส่วนแสดงรายการสินค้าและฟิลเตอร์
    const categoryFilters = document.querySelectorAll('.category-filter');
    const coffeeItems = document.querySelectorAll('.coffee-item');

    // -----------------------------------------------------------------------------
    // 3. STATE VARIABLES
    // -----------------------------------------------------------------------------
    // ตัวแปรที่ใช้เก็บสถานะปัจจุบันของแอปพลิเคชัน

    let currentCoffee = null; // เก็บข้อมูลของกาแฟที่ผู้ใช้กำลังเลือกใน Modal
    let currentOptions = {    // เก็บตัวเลือก (อุณหภูมิ, เมล็ด, อื่นๆ) ที่ผู้ใช้เลือกสำหรับ currentCoffee
        temperature: 'hot',
        beans: 'house',
        sweetness: 'normal',
        shot: '0'
    };
    let cart = []; // Array เก็บรายการสินค้าทั้งหมดที่ผู้ใช้เพิ่มลงในตะกร้า

    // -----------------------------------------------------------------------------
    // 4. CATEGORY FILTER FUNCTIONALITY
    // -----------------------------------------------------------------------------
    // จัดการการคลิกฟิลเตอร์หมวดหมู่สินค้า เพื่อแสดงเฉพาะสินค้าในหมวดหมู่นั้นๆ
    categoryFilters.forEach(filter => {
        filter.addEventListener('click', () => {
            categoryFilters.forEach(f => f.classList.remove('active')); // ลบ active class จากฟิลเตอร์ทั้งหมด
            filter.classList.add('active'); // เพิ่ม active class ให้ฟิลเตอร์ที่ถูกคลิก
            const category = filter.getAttribute('data-category'); // ดึงค่าหมวดหมู่จาก data-attribute

            coffeeItems.forEach(item => { // วนลูปสินค้าทุกชิ้น
                // ถ้าหมวดหมู่เป็น 'all' หรือตรงกับสินค้า ให้แสดง, มิฉะนั้นซ่อน
                item.style.display = (category === 'all' || item.getAttribute('data-category') === category) ? 'block' : 'none';
            });
        });
    });

    // -----------------------------------------------------------------------------
    // 5. INITIAL PRODUCT STOCK DISPLAY UPDATE
    // -----------------------------------------------------------------------------
    // ตรวจสอบสต็อกสินค้าแต่ละรายการเมื่อหน้าเว็บโหลด และแสดงป้าย "สินค้าหมด" หากจำเป็น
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

    // -----------------------------------------------------------------------------
    // 6. COFFEE ITEM CLICK HANDLER (SHOW OPTIONS MODAL)
    // -----------------------------------------------------------------------------
    // เมื่อผู้ใช้คลิกที่รายการสินค้ากาแฟ จะแสดง Modal สำหรับเลือกตัวเลือกเพิ่มเติม
    coffeeItems.forEach(item => {
        item.addEventListener('click', () => {
            const stock = parseInt(item.getAttribute('data-stock'), 10);
            const name = item.getAttribute('data-name');

            // ตรวจสอบสต็อกก่อนเปิด Modal
            if (item.classList.contains('out-of-stock') || isNaN(stock) || stock <= 0) {
                showToast(`${name} สินค้าหมดสต็อกแล้วค่ะ`, 'error', 3000);
                return;
            }
            
            // แสดงคอลัมน์ตะกร้าสินค้า (หากซ่อนอยู่)
            const cartColumnElement = document.getElementById('cart-column');
            if(cartColumnElement) {
                cartColumnElement.style.display = 'block';
                cartColumnElement.style.visibility = 'visible';
            }

            // ดึงข้อมูลสินค้าจาก data-attributes
            const id = item.getAttribute('data-id');
            const price = parseInt(item.getAttribute('data-price'));
            const category = item.getAttribute('data-category');
            const img = item.getAttribute('data-img');
            currentCoffee = { id, name, price, category, img, stock }; // เก็บข้อมูลสินค้าที่เลือก

            // ตั้งค่าตัวเลือกเริ่มต้นตามหมวดหมู่
            currentOptions = {
                temperature: category === 'hot' ? 'hot' : (category === 'other' ? '' : 'cold'),
                beans: 'house', sweetness: 'normal', shot: '0'
            };

            // แสดง/ซ่อนกลุ่มตัวเลือกตามหมวดหมู่ (สินค้า 'other' อาจไม่มีตัวเลือกเหล่านี้)
            const isOtherCategory = category === 'other';
            temperatureOption.style.display = isOtherCategory ? 'none' : 'block';
            beansOption.style.display = isOtherCategory ? 'none' : 'block';
            shotOption.style.display = isOtherCategory ? 'none' : 'block';
            sweetnessOption.style.display = isOtherCategory ? 'none' : 'block';

            // อัปเดต UI ของตัวเลือกใน Modal ให้ตรงกับ currentOptions
            optionItems.forEach(optItem => {
                const optionGroup = optItem.parentElement.getAttribute('data-option');
                const value = optItem.getAttribute('data-value');
                const isSelected = (optionGroup === 'temperature' && value === currentOptions.temperature) ||
                                   (optionGroup === 'beans' && value === currentOptions.beans) ||
                                   (optionGroup === 'sweetness' && value === currentOptions.sweetness) ||
                                   (optionGroup === 'shot' && value === currentOptions.shot);
                optItem.classList.toggle('selected', isSelected);
            });

            selectedCoffeeName.textContent = name; // แสดงชื่อกาแฟใน Modal
            updateOrderSummary(currentCoffee, currentOptions); // อัปเดตสรุปรายการใน Modal

            // ควบคุมสถานะปุ่ม "เพิ่มรายการ"
            addToOrderBtn.disabled = currentCoffee.stock <= 0;
            addToOrderBtn.textContent = currentCoffee.stock <= 0 ? 'สินค้าหมด' : 'เพิ่มรายการ';

            // ไฮไลท์รายการสินค้าที่เลือก และแสดง Modal
            coffeeItems.forEach(ci => ci.classList.remove('selected'));
            item.classList.add('selected');
            optionsModal.classList.add('active');
        });
    });

    // -----------------------------------------------------------------------------
    // 7. OPTIONS MODAL CLOSE/CANCEL LOGIC
    // -----------------------------------------------------------------------------
    // ฟังก์ชันสำหรับปิด Modal ตัวเลือกสินค้า และรีเซ็ตสถานะบางอย่าง
    const closeOptionsModalAndRefreshCartView = () => {
        optionsModal.classList.remove('active');
        if (currentCoffee) { // ลบไฮไลท์ออกจากรายการสินค้าที่เคยเลือก
            const selectedItemVisual = document.querySelector(`.coffee-item[data-id="${currentCoffee.id}"]`);
            if (selectedItemVisual) selectedItemVisual.classList.remove('selected');
        }
        currentCoffee = null; // รีเซ็ตกาแฟที่กำลังเลือก
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal); // อัปเดต UI ตะกร้า
    };

    closeModalButton.addEventListener('click', closeOptionsModalAndRefreshCartView);
    cancelOrderButton.addEventListener('click', closeOptionsModalAndRefreshCartView);
    optionsModal.addEventListener('click', (e) => { // ปิด Modal เมื่อคลิกที่พื้นหลังสีเทา
        if (e.target === optionsModal) {
            closeOptionsModalAndRefreshCartView();
        }
    });

    // -----------------------------------------------------------------------------
    // 8. PAYMENT SUCCESS MODAL CLOSE LOGIC
    // -----------------------------------------------------------------------------
    // เมื่อปิด Modal ชำระเงินสำเร็จ จะล้างตะกร้าสินค้า
    closePaymentSuccessModalButton.addEventListener('click', () => {
        paymentSuccessModal.classList.remove('active');
        cart = []; // ล้างตะกร้า
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal); // อัปเดต UI ตะกร้า
    });

    // -----------------------------------------------------------------------------
    // 9. OPTION SELECTION IN MODAL
    // -----------------------------------------------------------------------------
    // เมื่อผู้ใช้เลือกตัวเลือกย่อย (เช่น ร้อน/เย็น) ใน Modal
    optionItems.forEach(item => {
        item.addEventListener('click', () => {
            const option = item.parentElement.getAttribute('data-option'); // กลุ่มตัวเลือก (temperature, beans, etc.)
            const value = item.getAttribute('data-value'); // ค่าที่เลือก
            
            // อัปเดต UI ของตัวเลือกในกลุ่มเดียวกัน
            item.parentElement.querySelectorAll('.option-item').forEach(sib => sib.classList.remove('selected'));
            item.classList.add('selected');
            
            currentOptions[option] = value; // อัปเดตค่าใน currentOptions
            if (currentCoffee) updateOrderSummary(currentCoffee, currentOptions); // อัปเดตสรุปรายการใน Modal
        });
    });

    // -----------------------------------------------------------------------------
    // 10. ADD TO ORDER (CART) LOGIC
    // -----------------------------------------------------------------------------
    // เมื่อผู้ใช้คลิกปุ่ม "เพิ่มรายการ" ใน Modal ตัวเลือกสินค้า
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

        // คำนวณราคาเพิ่มเติมจากตัวเลือก
        let extraPrice = 0;
        if (currentCoffee.category !== 'other') {
            if (currentOptions.temperature === 'cold') extraPrice += 10;
            if (currentOptions.temperature === 'blend') extraPrice += 15;
            if (currentOptions.shot === '1') extraPrice += 10;
            if (currentOptions.shot === '2') extraPrice += 20;
        }
        const pricePerUnitWithOptions = currentCoffee.price + extraPrice;

        // ตรวจสอบว่าสินค้าเดียวกัน (ID และตัวเลือกเหมือนกัน) มีอยู่ในตะกร้าแล้วหรือยัง
        const existingCartItemIndex = cart.findIndex(ci =>
            ci.coffee.id === currentCoffee.id &&
            JSON.stringify(ci.options) === JSON.stringify(currentOptions)
        );

        if (existingCartItemIndex > -1) { // ถ้ามีอยู่แล้ว ให้เพิ่มจำนวน
            // ตรวจสอบสต็อกคงเหลือก่อนเพิ่มจำนวน
            if (currentCoffee.stock < (cart[existingCartItemIndex].quantity + 1)) {
                showToast(`ขออภัย, ${currentCoffee.name} มีสินค้าในสต็อกไม่เพียงพอสำหรับเพิ่มอีก (เหลือ ${currentCoffee.stock} ชิ้น, ในตะกร้ามี ${cart[existingCartItemIndex].quantity} ชิ้นแล้ว)`, 'error', 5000);
                return;
            }
            cart[existingCartItemIndex].quantity += 1;
        } else { // ถ้ายังไม่มี ให้เพิ่มเป็นรายการใหม่
            const orderItem = {
                coffee: { ...currentCoffee },
                options: { ...currentOptions },
                quantity: 1,
                extraPrice: extraPrice,
                totalPrice: pricePerUnitWithOptions
            };
            cart.push(orderItem);
        }

        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
        closeOptionsModalAndRefreshCartView();
        showToast('เพิ่มรายการสำเร็จ!', 'success', 2000);
    });

    // -----------------------------------------------------------------------------
    // 11. CHECKOUT BUTTON LOGIC (SHOW PAYMENT METHOD MODAL)
    // -----------------------------------------------------------------------------
    // เมื่อคลิกปุ่ม "ชำระเงิน" จะแสดง Modal เลือกช่องทางการชำระเงิน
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

    // -----------------------------------------------------------------------------
    // 12. PAYMENT METHOD SELECTION LOGIC
    // -----------------------------------------------------------------------------
    let selectedPaymentMethod = 'cash'; // ค่าเริ่มต้น
    const updatePaymentSelection = (method) => {
        selectedPaymentMethod = method;
        // อัปเดต UI ของปุ่ม div
        paymentOptions.forEach(option => option.classList.toggle('selected', option.getAttribute('data-method') === method));
        // อัปเดตสถานะ checked ของ radio button
        paymentRadios.forEach(radio => radio.checked = ((radio.id === 'cash-option' && method === 'cash') || (radio.id === 'promptpay-option' && method === 'promptpay')));
        // แสดง/ซ่อนส่วนของ PromptPay QR Code
        if(promptpaySection) promptpaySection.style.display = method === 'promptpay' ? 'block' : 'none';
    };

    paymentOptions.forEach(option => option.addEventListener('click', () => updatePaymentSelection(option.getAttribute('data-method'))));
    paymentRadios.forEach(radio => radio.addEventListener('change', () => {
        if (radio.checked) updatePaymentSelection(radio.id === 'cash-option' ? 'cash' : 'promptpay');
    }));
    updatePaymentSelection('cash'); // ตั้งค่าเริ่มต้นเมื่อโหลดหน้า

    // -----------------------------------------------------------------------------
    // 13. CANCEL/CLOSE PAYMENT METHOD MODAL LOGIC
    // -----------------------------------------------------------------------------
    if(cancelPaymentButton) cancelPaymentButton.addEventListener('click', () => paymentMethodModal.classList.remove('active'));
    if(closePaymentMethodButton) closePaymentMethodButton.addEventListener('click', () => paymentMethodModal.classList.remove('active'));
    
    // -----------------------------------------------------------------------------
    // 14. CONFIRM PAYMENT AND SEND TO BACKEND
    // -----------------------------------------------------------------------------
    // เมื่อผู้ใช้ยืนยันการชำระเงิน จะรวบรวมข้อมูลออเดอร์และส่งไปยัง Backend
    confirmPaymentButton.addEventListener('click', async () => {
        if (cart.length === 0) {
            showToast('ตะกร้าสินค้าว่างเปล่า ไม่สามารถดำเนินการต่อได้', 'error', 3000);
            return;
        }
        paymentMethodModal.classList.remove('active'); // ซ่อน Modal เลือกช่องทาง

        // เตรียมข้อมูลที่จะส่ง (Payload)
        const totalAmount = cart.reduce((sum, item) => sum + (item.totalPrice * item.quantity), 0);
        const orderPayload = {
            cart: cart.map(item => ({
                coffee: { id: item.coffee.id, name: item.coffee.name },
                options: item.options,
                quantity: item.quantity,
            })),
            paymentMethod: selectedPaymentMethod,
            total: totalAmount,
            timestamp: new Date().toISOString()
        };

        try { // ส่ง Request ไปยัง Backend
            const response = await fetch('http://localhost:5000/api/order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload)
            });
            const responseData = await response.json();

            if (!response.ok) { // ถ้า Backend ตอบกลับมาว่ามีปัญหา
                const error = new Error(responseData.message || `HTTP error! status: ${response.status}`);
                error.status = response.status;
                error.data = responseData; // อาจมีข้อมูลเพิ่มเติมจาก Backend เช่น ชื่อสินค้าที่หมดสต็อก
                throw error; // ส่งต่อไปยัง catch block
            }

            // ---- ถ้าสำเร็จ: แสดง Modal ยืนยันการสั่งซื้อ ----
            console.log('✅ Order saved:', responseData);
            const paymentOrderDetails = document.getElementById('payment-order-details');
            const paymentTotalSpan = document.getElementById('payment-total');
            const paymentMethodDisplay = document.getElementById('payment-method-display');
            
            let orderDetailsHTML = '';
            cart.forEach(item => {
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

        } catch (err) { // ---- ถ้าเกิด Error: แสดงข้อความแจ้งเตือน ----
            console.error('❌ Error submitting order:', err);
            console.log('[DEBUG scripts.js] Error object in catch:', JSON.stringify(err, Object.getOwnPropertyNames(err), 2));

            let finalErrorMessageToShow = 'เกิดข้อผิดพลาดในการสั่งซื้อ';
            let finalDuration = 5000;

            // พยายามใช้ข้อความ Error จาก Backend ถ้ามี
            if (err.data && err.data.message) {
                finalErrorMessageToShow = err.data.message;
            } else if (err.message && !String(err.message).toLowerCase().includes("http error")) {
                finalErrorMessageToShow = err.message;
            }

            // กรณีพิเศษสำหรับ Error เกี่ยวกับสต็อกสินค้า (status 400 หรือ 409)
            if ((err.status === 400 || err.status === 409)) {
                console.log('[DEBUG scripts.js] Error status is 400 or 409.');
                if (err.data && err.data.product_name) { // ถ้า Backend ส่งชื่อสินค้าที่มีปัญหามา
                    console.log('[DEBUG scripts.js] err.data.product_name found:', err.data.product_name);
                    finalErrorMessageToShow = `ขออภัย, สินค้า "${err.data.product_name}" อาจมีสต็อกไม่เพียงพอ กรุณาตรวจสอบตะกร้าและลองอีกครั้ง`;
                    finalDuration = 7000; // แสดงนานขึ้นเพื่อให้ผู้ใช้อ่านทัน
                } else {
                    console.log('[DEBUG scripts.js] err.data.product_name NOT found.');
                }
                updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal); // รีเฟรชตะกร้า เผื่อมีการเปลี่ยนแปลงจาก Backend
            } else {
                console.log('[DEBUG scripts.js] Error status is NOT 400 or 409. Status:', err.status);
            }
            
            console.log(`[DEBUG scripts.js] PRE-showToast: message="${finalErrorMessageToShow}", type="error", duration=${finalDuration}`);
            showToast(finalErrorMessageToShow, 'error', finalDuration);
        }
    });

    // -----------------------------------------------------------------------------
    // 15. INITIAL UI UPDATE
    // -----------------------------------------------------------------------------
    // อัปเดต UI ของตะกร้าสินค้าครั้งแรกเมื่อหน้าเว็บโหลดเสร็จ
    updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
});