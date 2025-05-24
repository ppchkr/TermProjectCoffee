const express = require('express');
const router = express.Router();
const Order = require('../model/order');
const User = require('../model/user');
const Products = require('../model/product');
const OrderItem = require('../model/orderItem');

// ✅ สร้างคำสั่งซื้อใหม่
router.post('/', async (req, res) => {
  try {
    const { cart, paymentMethod } = req.body;

    //const user = await User.findOne({ name: user_name });
    //if (!user) return res.status(404).json({ message: 'ไม่พบบัญชีผู้ใช้' });

    const processedItems = [];
    let total_amount = 0;

    for (const item of items) {
      const product = await Products.findOne({ name: item.menu_name });
      if (!product) return res.status(400).json({ message: `ไม่พบเมนูชื่อ: ${item.menu_name}` });

      const basePrice = product.price;
      let extraCost = 0;

      // ✅ คิดราคาเพิ่ม: เย็น +10 บาท
      if (item.options?.temperature === 'cold') {
        extraCost += 10;
      }

      // ✅ คิดราคาเพิ่ม: เพิ่มช็อต
      if (item.options?.shot === '1') {
        extraCost += 10;
      } else if (item.options?.shot === '2') {
        extraCost += 20;
      }

      const finalPrice = basePrice + extraCost;
      const subtotal = finalPrice * item.qty;
      total_amount += subtotal;

      processedItems.push({
        menu_id: product._id,
        menu_name: product.name,
        price: finalPrice,
        qty: item.qty,
        subtotal,
        customizations: item.customizations || [],
        options: item.options || {}
      });
    }

    const count = await Order.countDocuments();
    const orderId = `ORD${(count + 1).toString().padStart(3, '0')}`;

    const newOrder = new Order({
      order_id: orderId,
      user_id: user._id,
      items: processedItems,
      total_amount,
      status: 'รอดำเนินการ',
      order_time: Date.now()
    });

    await newOrder.save();

    for (const item of cart) {
      await new OrderItem({
        order_id: newOrder._id,
        product_id: item.menu_id,
        product_name: item.menu_name,
        quantity: item.qty,
        Unit_price: item.price
      }).save();
    }

    res.status(201).json({ message: 'สร้างคำสั่งซื้อสำเร็จ', order_id: newOrder.order_id });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ', error: err.message });
  }
});

module.exports = router;
