const express = require('express');
const router = express.Router();
const OrderItem = require('../model/orderItem');


// ✅ [POST] /api/order-item
// เพิ่มรายการสินค้าในคำสั่งซื้อ
// รับข้อมูล: { order_id, product_id, quantity, Unit_price }
// ใช้ในกรณีต้องการเพิ่มสินค้าลงในออเดอร์ภายหลัง (หรือใช้ภายในระบบอัตโนมัติ)
// ตอบกลับ: รายการที่เพิ่มสำเร็จ
router.post('/', async (req, res) => {
  try {
    const { order_id, product_id, quantity, Unit_price } = req.body;

    const newItem = new OrderItem({ order_id, product_id, quantity, Unit_price });
    await newItem.save();

    res.status(201).json({ message: 'เพิ่มรายการในคำสั่งซื้อสำเร็จ', data: newItem });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});


// ✅ [GET] /api/order-item
// ดึงรายการสินค้าทั้งหมด หรือกรองตาม order_id ด้วย query param `?order=...`
// เช่น: /api/order-item?order=ORD001
// ตอบกลับ: รายการสินค้าในออเดอร์ (พร้อมชื่อและราคาสินค้า, รหัสและสถานะออเดอร์)
router.get('/', async (req, res) => {
  try {
    const query = {};
    if (req.query.order) {
      query.order_id = req.query.order;
    }

    const items = await OrderItem.find(query)
      .populate({
        path: 'product_id',
        select: 'name price' // ✅ แสดงชื่อและราคาสินค้า
      })
      .populate({
        path: 'order_id',
        select: 'order_id total_amount status' // ✅ แสดงข้อมูลคำสั่งซื้อเบื้องต้น
      });

    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});


// ✅ [GET] /api/order-item/:id
// ดึงรายการสินค้าเดี่ยวด้วย ID
// ตอบกลับ: รายละเอียดสินค้าในออเดอร์ พร้อมข้อมูลเมนูและสถานะออเดอร์
router.get('/:id', async (req, res) => {
  try {
    const item = await OrderItem.findById(req.params.id)
      .populate({ path: 'product_id', select: 'name price' })
      .populate({ path: 'order_id', select: 'order_id total_amount status' });

    if (!item) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});


// ✅ [DELETE] /api/order-item/:id
// ลบรายการสินค้าในคำสั่งซื้อ
// ตอบกลับ: ข้อความยืนยันการลบ
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await OrderItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json({ message: 'ลบรายการสำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;
