const express = require('express');
const router = express.Router();
const Payment = require('../model/payment');
const Order = require('../model/order');

// ✅ [POST] /api/payment
// สร้างข้อมูลการชำระเงินแบบใช้ order_id (ORD###)
router.post('/', async (req, res) => {
  try {
    const { order_id, amount, payment_method } = req.body;

    const order = await Order.findOne({ order_id }); // หา Order ด้วยรหัส ORD###
    if (!order) {
      return res.status(400).json({ message: `ไม่พบคำสั่งซื้อรหัส: ${order_id}` });
    }

    const newPayment = new Payment({
      order_id: order._id, // ✅ ใช้ _id (ObjectId) ของ Order
      amount,
      payment_method
    });

    await newPayment.save();
    res.status(201).json({ message: 'สร้างการชำระเงินสำเร็จ', data: newPayment });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ✅ [GET] /api/payment
// ดึงข้อมูลการชำระเงินทั้งหมด
router.get('/', async (req, res) => {
  try {
    const payments = await Payment.find().populate('order_id'); // ✅ ตอนนี้ order_id เป็น ref ได้
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ✅ [GET] /api/payment/:id
// ดึงรายการชำระเงินตาม payment_id
router.get('/:id', async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id).populate('order_id');
    if (!payment) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ✅ [PUT] /api/payment/:id
// แก้ไขข้อมูลการชำระเงิน
router.put('/:id', async (req, res) => {
  try {
    const { amount, status, payment_method } = req.body;

    const updated = await Payment.findByIdAndUpdate(
      req.params.id,
      { amount, status, payment_method },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json({ message: 'อัปเดตสำเร็จ', data: updated });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ✅ [DELETE] /api/payment/:id
// ลบข้อมูลการชำระเงิน
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Payment.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json({ message: 'ลบสำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ✅ [POST] /api/payment/orders/bycode/:order_id/pay
// ชำระเงินโดยใช้ order_id เช่น ORD007
router.post('/orders/bycode/:order_id/pay', async (req, res) => {
  try {
    const { order_id } = req.params;
    const { amount, payment_method } = req.body;

    const order = await Order.findOne({ order_id });
    if (!order) {
      return res.status(404).json({ message: `ไม่พบคำสั่งซื้อรหัส: ${order_id}` });
    }

    const newPayment = new Payment({
      order_id: order._id, // ✅ ต้องใช้ ObjectId
      amount,
      payment_method,
      status: 'เสร็จสมบูรณ์',
      paid_at: new Date()
    });

    await newPayment.save();

    // อัปเดตสถานะในคำสั่งซื้อ
    order.payment_id = newPayment._id;
    order.status = 'เสร็จสมบูรณ์';
    await order.save();

    res.status(201).json({ message: 'ชำระเงินสำเร็จ', data: newPayment });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;
