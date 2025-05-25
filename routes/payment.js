const express = require('express');
const router = express.Router();

// นำเข้าโมเดลที่เกี่ยวข้อง
const Payment = require('../model/payment');
const Order = require('../model/order');
const Product = require('../model/product');     // สำหรับตัดสต็อกสินค้า
const OrderItem = require('../model/orderItem'); // สำหรับดูว่ามีสินค้าอะไรบ้างในคำสั่งซื้อนี้

// ------------------------------------------
// ✅ เส้นทาง POST: ชำระเงินโดยใช้รหัสคำสั่งซื้อ (เช่น ORD001)
// URL: /api/payment/orders/bycode/:order_id/pay
// ------------------------------------------
router.post('/orders/bycode/:order_id/pay', async (req, res) => {
  try {
    const { order_id } = req.params; // รับ order_id จาก URL เช่น ORD001
    const { amount, payment_method } = req.body; // รับข้อมูลยอดเงินและวิธีชำระเงินจาก body

    // 1. ค้นหา Order ด้วย order_id (ซึ่งเป็น String ที่ frontend ส่งมา)
    const order = await Order.findOne({ order_id: order_id });
    if (!order) {
      return res.status(404).json({ message: `ไม่พบคำสั่งซื้อรหัส: ${order_id}` });
    }

    // 2. สร้างเอกสาร Payment ใหม่ (ถือว่าชำระแล้วทันที)
    const newPayment = new Payment({
      order_id: order._id, // เก็บ ObjectId ของ Order เพื่อความสัมพันธ์ระหว่างตาราง
      amount,
      payment_method,
      status: 'เสร็จสมบูรณ์', // กำหนดสถานะว่า "ชำระเงินเรียบร้อย"
      paid_at: new Date() // บันทึกเวลาที่ชำระ
    });
    await newPayment.save(); // บันทึกการชำระเงิน

    // 3. อัปเดต Order เพื่อเชื่อมโยงกับ Payment และเปลี่ยนสถานะ Order
    order.payment_id = newPayment._id; // ผูก payment เข้ากับ order
    order.status = 'เสร็จสมบูรณ์';     // เปลี่ยนสถานะ order
    await order.save();

    // -------------------------------
    // 4. เริ่มการตัดสต็อกสินค้า
    // -------------------------------
    // ดึงรายการสินค้าทั้งหมดของ Order นี้ (จาก collection OrderItem)
    const orderItemsForStockDeduction = await OrderItem.find({ order_id: order._id });

    if (orderItemsForStockDeduction && orderItemsForStockDeduction.length > 0) {
      for (const item of orderItemsForStockDeduction) {
        // วนลูปเพื่อเอา product_id และ quantity ไปหักสต็อกใน Product
        try {
          const product = await Product.findById(item.product_id);
          if (product) {
            // ตรวจสอบว่าสินค้ามีจำนวนในสต็อกเพียงพอหรือไม่
            if (product.stock >= item.quantity) {
              product.stock -= item.quantity; // หักจำนวน
              await product.save(); // บันทึก
              console.log(`✔️ Stock updated: ${product.name} เหลือ ${product.stock}`);
            } else {
              console.warn(`❗ สต็อกไม่พอสำหรับ ${product.name}. ต้องการ ${item.quantity} แต่มีแค่ ${product.stock}`);
             
            }
          } else {
            console.warn(`❗ ไม่พบสินค้า ID: ${item.product_id} ในฐานข้อมูล`);
          }
        } catch (stockError) {
          console.error(`❌ เกิดข้อผิดพลาดในการอัปเดตสต็อกของสินค้า ${item.product_id}:`, stockError);
        }
      }
      console.log(`🎯 การตัดสต็อกเสร็จสิ้นสำหรับ Order ${order.order_id}`);
    } else {
      console.warn(`⚠️ ไม่พบ OrderItems สำหรับคำสั่งซื้อ ${order.order_id} เพื่อทำการตัดสต็อก`);
    }

    // 5. ส่ง response กลับไปให้ frontend
    res.status(201).json({
      message: '✅ ชำระเงินสำเร็จ และดำเนินการอัปเดตสต็อกเรียบร้อย',
      data: newPayment
    });

  } catch (error) {
    // ถ้ามีข้อผิดพลาดเกิดขึ้นในขั้นตอนใด ๆ
    console.error('❌ Error in payment process:', error);
    res.status(500).json({
      message: 'เกิดข้อผิดพลาดในกระบวนการชำระเงิน',
      error: error.message
    });
  }
});

module.exports = router;
