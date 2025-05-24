import { updateOrderSummary, showToast, updateCartUI } from './function.js';

document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements

    const paymentModal = document.getElementById('payment-modal');
    const closeModal = document.getElementById('close-modal');
    const cancelOrder = document.getElementById('cancel-order');
    const orderSummaryText = document.getElementById('order-summary-text');
    const totalPrice = document.getElementById('total-price');
    const addToOrderBtn = document.getElementById('add-to-order');
    const cartItemsDiv = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const checkoutButton = document.getElementById('checkout-button');
    const closePayment = document.getElementById('close-payment');
    const categoryFilters = document.querySelectorAll('.category-filter');
    const coffeeItems = document.querySelectorAll('.coffee-item');
    const optionsModal = document.getElementById('options-modal');
    const selectedCoffeeName = document.getElementById('selected-coffee-name');
    const optionItems = document.querySelectorAll('.option-item');
    const temperatureOption = document.getElementById('temperature-option');
    const beansOption = document.getElementById('beans-option');
    const sweetnessOption = document.getElementById('sweetness-option');
    const shotOption = document.getElementById('shot-option');
    const cartColumn = document.getElementById('cart-column');

    
    
    let currentCoffee = {
        name: "Latte",
        price: 50,
        category: "coffee"
    };
    let currentOptions = {
        temperature: 'hot',
        beans: 'house',
        sweetness: 'normal',
        shot: '0'
    };
    let cart = [];
    
    // Category filter functionality
    categoryFilters.forEach(filter => {
        filter.addEventListener('click', () => {
            // Remove active class from all filters
            categoryFilters.forEach(f => f.classList.remove('active'));
            // Add active class to clicked filter
            filter.classList.add('active');
            
            const category = filter.getAttribute('data-category');
            
            // Show/hide coffee items based on category
            coffeeItems.forEach(item => {
                if (category === 'all') {
                    item.style.display = 'block';
                } else {
                    if (item.getAttribute('data-category') === category) {
                        item.style.display = 'block';
                    } else {
                        item.style.display = 'none';
                    }
                }
            });
        });
    });

    // Coffee selection - Show modal
    coffeeItems.forEach(item => {
        item.addEventListener('click', () => {
            cartColumn.style.display = 'block'; 
            cartColumn.style.visibility = 'visible'; 
            const id = item.getAttribute('data-id');
            const name = item.getAttribute('data-name');
            const price = parseInt(item.getAttribute('data-price'));
            const category = item.getAttribute('data-category');
            const img = item.getAttribute('data-img');
            
            
            currentCoffee = { id, name, price, category, img };
            
            // Reset options with temperature based on item category
            currentOptions = {
                temperature: category === 'hot' ? 'hot' : 'cold',
                beans: 'house',
                sweetness: 'normal',
                shot: '0'
            };
            
            // Show/hide option groups based on category
            if (category === 'other') {
                temperatureOption.style.display = 'none';
                beansOption.style.display = 'none';
                shotOption.style.display = 'none';
                sweetnessOption.style.display = 'none';
            } else {
                temperatureOption.style.display = 'block';
                beansOption.style.display = 'block';
                shotOption.style.display = 'block';
                sweetnessOption.style.display = 'block';
            }
            
            // Reset option selections
            optionItems.forEach(optItem => {
                const option = optItem.parentElement.getAttribute('data-option');
                const value = optItem.getAttribute('data-value');
                
                if (
                    (option === 'temperature' && value === currentOptions.temperature) ||
                    (option === 'beans' && value === 'house') ||
                    (option === 'sweetness' && value === 'normal') ||
                    (option === 'shot' && value === '0')
                ) {
                    optItem.classList.add('selected');
                } else {
                    optItem.classList.remove('selected');
                }
            });
            
            // Update the UI
            selectedCoffeeName.textContent = name;
            updateOrderSummary(currentCoffee, currentOptions);
            
            // Highlight selected item
            coffeeItems.forEach(coffeeItem => {
                coffeeItem.classList.remove('selected');
            });
            item.classList.add('selected');
            
            // Show modal
            optionsModal.classList.add('active');
        });
    });

    // Close modal
    closeModal.addEventListener('click', () => {
        cartColumn.style.display = 'none'; 
        cartColumn.style.visibility = 'hidden';
        optionsModal.classList.remove('active');
    });

    // Cancel order
    cancelOrder.addEventListener('click', () => {
        cartColumn.style.display = 'none'; 
        cartColumn.style.visibility = 'hidden';
        optionsModal.classList.remove('active');
    });

    // Close modal when clicking outside content
    optionsModal.addEventListener('click', (e) => {
        if (e.target === optionsModal) {
            cartColumn.style.display = 'none'; 
            cartColumn.style.visibility = 'hidden';
            optionsModal.classList.remove('active');
        }
    });

    // Close payment modal
    closePayment.addEventListener('click', () => {
        cartColumn.style.display = 'none'; 
        cartColumn.style.visibility = 'hidden';
        paymentModal.classList.remove('active');
        // Clear cart after payment
        cart = [];
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
    });

    // Option selection
    optionItems.forEach(item => {
        item.addEventListener('click', () => {
            const option = item.parentElement.getAttribute('data-option');
            const value = item.getAttribute('data-value');
            
            // Remove selected class from siblings
            const siblings = item.parentElement.querySelectorAll('.option-item');
            siblings.forEach(sib => sib.classList.remove('selected'));
            
            // Add selected class to clicked item
            item.classList.add('selected');
            
            // Update current options
            currentOptions[option] = value;
            
            // Update order summary
            updateOrderSummary(currentCoffee, currentOptions);
        });
    });

    // Add to order
    addToOrderBtn.addEventListener('click', () => {
        if (!currentCoffee) {
            console.error('Coffee item not selected');
            return;
        }

        // Calculate extra price
        let extraPrice = 0;

        // Skip extras for water or other non-coffee items
        if (currentCoffee.category !== 'other') {
            if (currentOptions.temperature === 'cold') extraPrice += 10;
            if (currentOptions.temperature === 'blend') extraPrice += 15;
            if (currentOptions.shot === '1') extraPrice += 10;
            if (currentOptions.shot === '2') extraPrice += 20;
        }

        // Create order item
        const orderItem = {
            coffee: currentCoffee,
            options: {...currentOptions},
            extraPrice: extraPrice,
            totalPrice: currentCoffee.price + extraPrice
        };

        // Add to cart
        cart.push(orderItem);

        // Update the UI
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);

        // Close modal
        optionsModal.classList.remove('active');

        // Show success message
        showToast('เพิ่มรายการสำเร็จ!');

        // Deselect coffee item
        coffeeItems.forEach(item => {
            item.classList.remove('selected');
        });
    });

    // Checkout - Show payment method selection modal
    checkoutButton.addEventListener('click', () => {
        if (cart.length === 0) return;

        // Update payment amount in the payment method modal
        const paymentMethodTotal = document.getElementById('payment-method-total');
        let total = 0;

        cart.forEach(item => {
            total += item.totalPrice;
        });

        paymentMethodTotal.textContent = total;

        // Show payment method selection modal
        document.getElementById('payment-method-modal').classList.add('active');
    });

    // Payment method selection
    let selectedPaymentMethod = 'cash';

    // Payment method option click handlers
    const paymentOptions = document.querySelectorAll('.payment-option');
    paymentOptions.forEach(option => {
        option.addEventListener('click', () => {
            // Update selected state visually
            paymentOptions.forEach(o => o.classList.remove('selected'));
            option.classList.add('selected');
            
            // Set the corresponding radio button
            const radio = option.querySelector('input[type="radio"]');
            radio.checked = true;
            
            // Update the selected payment method
            selectedPaymentMethod = option.getAttribute('data-method');
            
            // Show or hide PromptPay section based on selection
            const promptpaySection = document.querySelector('.promptpay-section');
            if (selectedPaymentMethod === 'promptpay') {
                promptpaySection.style.display = 'block';
            } else {
                promptpaySection.style.display = 'none';
            }
        });
    });

    // Radio button change handling
    const paymentRadios = document.querySelectorAll('input[name="payment-method"]');
    paymentRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            if (radio.checked) {
                const method = radio.id === 'cash-option' ? 'cash' : 'promptpay';
                selectedPaymentMethod = method;
                
                // Update visual selection
                paymentOptions.forEach(option => {
                    if (option.getAttribute('data-method') === method) {
                        option.classList.add('selected');
                    } else {
                        option.classList.remove('selected');
                    }
                });
                
                // Show or hide PromptPay section
                const promptpaySection = document.querySelector('.promptpay-section');
                promptpaySection.style.display = method === 'promptpay' ? 'block' : 'none';
            }
        });
    });

    // Cancel payment
    document.getElementById('cancel-payment').addEventListener('click', () => {
        document.getElementById('payment-method-modal').classList.remove('active');
    });

    // Close payment method modal
    document.getElementById('close-payment').addEventListener('click', () => {
        document.getElementById('payment-success-modal').classList.remove('active');
        cart = [];
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
    });

    // Confirm payment
    document.getElementById('confirm-payment').addEventListener('click', () => {
        // Close payment method modal
        document.getElementById('payment-method-modal').classList.remove('active');

        // Populate order details in payment success modal
        const paymentOrderDetails = document.getElementById('payment-order-details');
        const paymentTotal = document.getElementById('payment-total');
        const paymentMethodDisplay = document.getElementById('payment-method-display');

        let orderDetailsHTML = '';
        let total = 0;

        cart.forEach(item => {
            let badgesHTML = '';
            
            // Create badges for options - Skip for water or other non-coffee items
            if (item.coffee.category !== 'other') {
                // Temperature badge
                let tempLabel = '';
                switch (item.options.temperature) {
                    case 'hot': tempLabel = 'ร้อน'; break;
                    case 'cold': tempLabel = 'เย็น'; break;
                }
                if (tempLabel) {
                    badgesHTML += `<span class="order-item-badge badge-temp">${tempLabel}</span>`;
                }
                
                // Bean badge
                let beanLabel = '';
                switch (item.options.beans) {
                    case 'house': beanLabel = 'เมล็ดประจำร้าน'; break;
                    case 'arabica': beanLabel = 'เมล็ดคั่วเข้ม'; break;
                    case 'robusta': beanLabel = 'เมล็ดคั่วกลาง'; break;
                    case 'blend': beanLabel = 'เมล็ดคั่วอ่อน'; break;
                }
                if (beanLabel) {
                    badgesHTML += `<span class="order-item-badge badge-bean">${beanLabel}</span>`;
                }
                
                // Sweetness badge
                let sweetLabel = '';
                switch (item.options.sweetness) {
                    case 'normal': sweetLabel = 'หวานปกติ'; break;
                    case 'less': sweetLabel = 'หวานน้อย'; break;
                    case 'more': sweetLabel = 'หวานมาก'; break;
                    case 'none': sweetLabel = 'ไม่หวาน'; break;
                }
                if (sweetLabel) {
                    badgesHTML += `<span class="order-item-badge badge-sweet">${sweetLabel}</span>`;
                }
                
                // Shot badge
                let shotLabel = '';
                if (item.options.shot === '1') shotLabel = 'เพิ่ม 1 ช็อต';
                if (item.options.shot === '2') shotLabel = 'เพิ่ม 2 ช็อต';
                if (shotLabel) {
                    badgesHTML += `<span class="order-item-badge badge-shot">${shotLabel}</span>`;
                }
            }
            
            orderDetailsHTML += `
                <div class="order-item">
                    <div class="order-item-image">
                        <img src="${item.coffee.img}" alt="${item.coffee.name}">
                    </div>
                    <div class="order-item-details">
                        <div class="order-item-name">${item.coffee.name}</div>
                        <div class="order-item-options">
                            ${badgesHTML}
                        </div>
                        <div class="order-item-price">${item.totalPrice} บาท</div>
                    </div>
                </div>
            `;
            
            total += item.totalPrice;
        });

        paymentOrderDetails.innerHTML = orderDetailsHTML;
        paymentTotal.textContent = total;

        // Set payment method display
        paymentMethodDisplay.textContent = selectedPaymentMethod === 'cash' ? 'เงินสด' : 'พร้อมเพย์';

        // Show payment success modal
        document.getElementById('payment-success-modal').classList.add('active');

        const orderPayload = {
        cart: cart,  // ส่งรายการทั้งหมด
        paymentMethod: selectedPaymentMethod,
        total: total,
        timestamp: new Date().toISOString()
    };
            fetch('http://localhost:5000/api/order', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderPayload)
    })
    .then(response => {
        if (!response.ok) throw new Error('ส่งข้อมูลไม่สำเร็จ');
        return response.json();
    })
    .then(data => {
        console.log('✅ Order saved:', data);
        // หรือแสดงข้อความสำเร็จเพิ่มก็ได้
    })
    .catch(err => {
        console.error('❌ ส่งข้อมูลไป backend ล้มเหลว:', err);
        showToast('เกิดข้อผิดพลาดในการส่งข้อมูลไปยังเซิร์ฟเวอร์');
    });
    });

    // Close payment success modal
    document.getElementById('close-payment-success').addEventListener('click', () => {
        document.getElementById('payment-success-modal').classList.remove('active');
        // Clear cart after payment
        cart = [];
        updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
    });

    // Initial UI update
    updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
});

