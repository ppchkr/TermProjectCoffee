
export function updateOrderSummary(coffee, options) {
    const orderSummaryText = document.getElementById('order-summary-text');
    const totalPrice = document.getElementById('total-price');

    
    // คำนวณราคาเพิ่มเติม
    let extraPrice = 0;
    
    // ข้ามการคำนวณสำหรับ water หรือสินค้าที่ไม่ใช่กาแฟ
    if (coffee.category !== 'other') {
        if (options.temperature === 'cold') extraPrice += 10;
        if (options.shot === '1') extraPrice += 10;
        if (options.shot === '2') extraPrice += 20;
    }
    
    // สร้างข้อความสรุปออเดอร์
    let summary = `${coffee.name}`;
    
    // เพิ่มตัวเลือกเฉพาะสำหรับกาแฟ
    if (coffee.category !== 'other') {
        let temp = '';
        if (options.temperature === 'hot') temp = 'ร้อน';
        if (options.temperature === 'cold') temp = 'เย็น';
        
        let beans = '';
        if (options.beans === 'house') beans = 'เมล็ดประจำร้าน';
        if (options.beans === 'arabica') beans = 'เมล็ดคั่วเข้ม';
        if (options.beans === 'robusta') beans = 'เมล็ดคั่วกลาง';
        if (options.beans === 'blend') beans = 'เมล็ดคั่วอ่อน';
        
        let sweetness = '';
        if (options.sweetness === 'normal') sweetness = 'หวานปกติ';
        if (options.sweetness === 'less') sweetness = 'หวานน้อย';
        if (options.sweetness === 'more') sweetness = 'หวานมาก';
        if (options.sweetness === 'none') sweetness = 'ไม่หวาน';
        
        let shot = '';
        if (options.shot === '1') shot = '+ 1 ช็อต';
        if (options.shot === '2') shot = '+ 2 ช็อต';
        
        summary += ` (${temp}, ${beans}, ${sweetness} ${shot})`;
    }
    
    orderSummaryText.textContent = summary;
    totalPrice.textContent = coffee.price + extraPrice;
}

export function showToast(message) {
    // สร้าง toast element ถ้ายังไม่มี
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    
    // กำหนดข้อความและแสดง toast
    toast.textContent = message;
    toast.classList.add('show');
    
    // ซ่อน toast หลังจาก 3 วินาที
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

export function updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal) {
    const cartColumn = document.getElementById('cart-column');
    // ล้างเนื้อหาปัจจุบันในตะกร้า
    cartItemsDiv.innerHTML = '';
    
    // ถ้าตะกร้าว่าง
    if (cart.length === 0) {
        cartItemsDiv.innerHTML = '<div class="empty-cart">ไม่มีรายการในตะกร้า</div>';
        checkoutButton.disabled = true;
        cartTotal.textContent = '0';
        cartColumn.style.display = 'none'; 
        cartColumn.style.visibility = 'hidden';
        return;
    }

    // มีสินค้าในตะกร้า → เปิดปุ่ม
    checkoutButton.disabled = false;
    
    // เพิ่มรายการลงในตะกร้า
    let total = 0;
    
    cart.forEach((item, index) => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        
        let optionsText = '';
        
        // สร้างข้อความตัวเลือกสำหรับกาแฟเท่านั้น
        if (item.coffee.category !== 'other') {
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
            if (item.options.shot === '1') shotText = '+ 1 ช็อต';
            if (item.options.shot === '2') shotText = '+ 2 ช็อต';
            
            optionsText = `${tempText}, ${beansText}, ${sweetnessText} ${shotText}`;
        }
        
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-name">${item.coffee.name}</div>
                <div class="cart-item-options">${optionsText}</div>
                <div class="cart-item-price">${item.totalPrice} บาท</div>
            </div>
            <button class="remove-item" data-index="${index}">×</button>
        `;
        
        cartItemsDiv.appendChild(cartItem);
        total += item.totalPrice;
    });
    
    // เพิ่ม event listener สำหรับปุ่มลบ
    const removeButtons = document.querySelectorAll('.remove-item');
    removeButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const index = parseInt(e.target.getAttribute('data-index'));
            cart.splice(index, 1);
            updateCartUI(cart, cartItemsDiv, checkoutButton, cartTotal);
            showToast('ลบรายการสำเร็จ!');
        });
    });
    
    // อัปเดตรวมทั้งหมด
    cartTotal.textContent = total;
    
    // เปิดใช้งานปุ่มชำระเงิน
    checkoutButton.classList.remove('disabled');
}