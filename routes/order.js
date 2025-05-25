const express = require('express');
const router = express.Router();

// นำเข้าโมเดลสำหรับ Order, Product, OrderItem และ Payment
const Order = require('../model/order');
const Product = require('../model/product');
const OrderItem = require('../model/orderItem');
const Payment = require('../model/payment');

// สร้างคำสั่งซื้อใหม่ (รวมการชำระเงินและตัดสต็อก)
router.post('/', async (req, res) => {
  try {
    const { cart, paymentMethod, total: frontendTotal, timestamp: frontendTimestamp } = req.body;

    // 1. ตรวจสอบว่ามีข้อมูลตะกร้าสินค้าส่งมาหรือไม่
    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      return res.status(400).json({ message: 'ข้อมูลตะกร้าสินค้าไม่ถูกต้อง' });
    }

    console.log('Received cart data from frontend:', JSON.stringify(cart, null, 2));

    // 2. ประมวลผลสินค้าแต่ละรายการในตะกร้า
    const processedItems = [];
    let total_amount = 0;

    for (const cartItem of cart) {
      const coffeeInfo = cartItem.coffee;

      // ตรวจสอบว่ามีข้อมูลสินค้าในแต่ละรายการหรือไม่
      if (!coffeeInfo || !coffeeInfo.id) {
        return res.status(400).json({ message: 'ข้อมูลสินค้าไม่ถูกต้องในตะกร้า' });
      }

      // ค้นหาสินค้าในฐานข้อมูลด้วย product_code หรือชื่อ
      let product = await Product.findOne({ product_code: coffeeInfo.id });
      if (!product) {
        product = await Product.findOne({ name: coffeeInfo.name });
      }

      // หากไม่พบสินค้า แจ้ง error
      if (!product) {
        return res.status(400).json({ message: `ไม่พบสินค้า: ${coffeeInfo.name || coffeeInfo.id}` });
      }

      const quantity = cartItem.quantity || 1;
      if (isNaN(quantity) || quantity <= 0) {
        return res.status(400).json({ message: `จำนวนสินค้าไม่ถูกต้องสำหรับ ${product.name}` });
      }

      // ตรวจสอบว่าสินค้ามีสต็อกเพียงพอหรือไม่
      if (product.stock < quantity) {
        return res.status(400).json({
          message: `สินค้า "${product.name}" มีไม่เพียงพอในสต็อก (เหลือ ${product.stock} ชิ้น)`
        });
      }

      // คำนวณราคาโดยรวมตาม option เช่น เย็น, เพิ่ม shot
      const basePrice = product.price;
      let extraCost = 0;
      const options = cartItem.options || {};

      if (options.temperature === 'cold') extraCost += 10;
      if (options.shot === '1') extraCost += 10;
      else if (options.shot === '2') extraCost += 20;

      const finalPricePerItem = basePrice + extraCost;
      const subtotal = finalPricePerItem * quantity;
      total_amount += subtotal;

      // เก็บข้อมูลรายการสินค้าเพื่อใช้สร้างเอกสารต่อไป
      processedItems.push({
        product_id: product._id,
        menu_name: product.name,
        price_per_item: finalPricePerItem,
        quantity,
        subtotal,
      });
    }

    // 3. สร้างเอกสาร Order หลัก
    const newOrder = new Order({
      items_summary: processedItems.map(p => ({
        product_name: p.menu_name,
        quantity: p.quantity,
        price_paid: p.price_per_item
      })),
      total_amount,
      status: 'รอดำเนินการ',
      order_time: new Date(frontendTimestamp || Date.now()),
      payment_method_selected: paymentMethod
    });

    await newOrder.save();

    // 4. สร้าง OrderItem แยกรายการสินค้า
    const orderItemIds = [];
    for (const pItem of processedItems) {
      const orderItem = new OrderItem({
        order_id: newOrder._id,
        product_id: pItem.product_id,
        product_name: pItem.menu_name,
        quantity: pItem.quantity,
        Unit_price: pItem.price_per_item,
        status: 'รอดำเนินการ'
      });
      await orderItem.save();
      orderItemIds.push(orderItem._id);
    }

    // 5. สร้าง Payment document (บันทึกข้อมูลการชำระเงิน)
    let paymentStatusForRecord = 'รอดำเนินการชำระเงิน';
    let orderFinalStatus = 'รอการชำระเงิน';

    // ถ้าเป็น cash หรือ promptpay ให้ถือว่าชำระเงินสำเร็จ
    if (paymentMethod === 'cash' || paymentMethod === 'promptpay') {
      paymentStatusForRecord = 'เสร็จสมบูรณ์';
      orderFinalStatus = 'เสร็จสมบูรณ์';
    }

    const newPayment = new Payment({
      order_id: newOrder._id,
      amount: newOrder.total_amount,
      payment_method: paymentMethod,
      status: paymentStatusForRecord,
      paid_at: (paymentStatusForRecord === 'เสร็จสมบูรณ์') ? new Date() : null,
    });

    await newPayment.save();

    // อัปเดต Order ให้เชื่อมกับ Payment และปรับสถานะ
    newOrder.payment_id = newPayment._id;
    newOrder.status = orderFinalStatus;
    await newOrder.save();

    // 6. ตัดสต็อกสินค้าหลังจากยืนยันคำสั่งซื้อ
    if (newOrder.status === 'เสร็จสมบูรณ์' || newOrder.status === 'กำลังเตรียมสินค้า') {
      for (const pItem of processedItems) {
        try {
          const productToUpdate = await Product.findById(pItem.product_id);
          if (productToUpdate) {
            // เช็คสต็อกอีกครั้งก่อนตัดจริง (ป้องกัน race condition)
            if (productToUpdate.stock >= pItem.quantity) {
              productToUpdate.stock -= pItem.quantity;
              await productToUpdate.save();
            } else {
              // ถ้าเจอว่า stock ไม่พอหลังจาก confirm แล้ว
              newOrder.status = 'สต็อกไม่เพียงพอณตอนตัดจริง';
              await newOrder.save();
              return res.status(409).json({
                message: `สินค้า "${productToUpdate.name}" สต็อกหมดระหว่างการยืนยัน กรุณาลองใหม่`,
                order_id: newOrder._id,
                product_name: productToUpdate.name,
                error_code: 'STOCK_CONFLICT_ON_DEDUCTION'
              });
            }
          }
        } catch (stockError) {
          // ถ้าเกิด error ระหว่างตัด stock
          newOrder.status = 'ผิดพลาดในการตัดสต็อก';
          await newOrder.save();
        }
      }
    }

    // 7. ส่งผลลัพธ์คำสั่งซื้อกลับไปที่ Frontend
    const finalOrderCheck = await Order.findById(newOrder._id);
    res.status(201).json({
      message: `คำสั่งซื้อสถานะ: ${finalOrderCheck.status}`,
      order: {
        id: finalOrderCheck._id,
        total_amount: finalOrderCheck.total_amount,
        status: finalOrderCheck.status,
        payment_status: newPayment.status,
        items: processedItems.map(it => ({
          name: it.menu_name,
          quantity: it.quantity,
          price: it.price_per_item
        }))
      }
    });

  } catch (err) {
    // กรณีเกิดข้อผิดพลาดอื่น ๆ
    console.error('Order creation process error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        message: 'เกิดข้อผิดพลาดในกระบวนการสร้างคำสั่งซื้อ',
        error: err.message,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
      });
    }
  }
});

// ดึงคำสั่งซื้อทั้งหมดเรียงจากล่าสุด
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find().sort({ order_time: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ', error: err.message });
  }
});

// ดึงข้อมูลคำสั่งซื้อแบบระบุ ID
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'ไม่พบคำสั่งซื้อ' });
    }
    res.json(order);
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'รูปแบบ ID ของคำสั่งซื้อไม่ถูกต้อง' });
    }
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ', error: err.message });
  }
});

module.exports = router;
