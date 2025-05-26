const express = require('express');
const router = express.Router();
const OrderItem = require('../model/orderItem'); // ตรวจสอบ path ให้ถูกต้อง หาก model อยู่ในโฟลเดอร์อื่น

// ✅ [POST] /api/order-item
// เพิ่มรายการสินค้าในคำสั่งซื้อ
// รับข้อมูล: { order_id, product_id, product_name, quantity, Unit_price, options }
// ตอบกลับ: รายการที่เพิ่มสำเร็จ
router.post('/', async (req, res) => {
  try {
    // ดึง options และ product_name (ถ้ามี) จาก req.body ด้วย
    const { order_id, product_id, product_name, quantity, Unit_price, options } = req.body;

    // สร้าง newItem โดยใส่ options และ product_name เข้าไปด้วย
    const newItem = new OrderItem({
      order_id,
      product_id,
      product_name, // เพิ่ม product_name ถ้าคุณต้องการให้บันทึกจาก request โดยตรง
      quantity,
      Unit_price,
      options       // เพิ่ม options ที่รับมาจาก request
    });

    //   ↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓
    //   ↓↓↓ console.log ที่เพิ่มเข้ามา ↓↓↓
    //   ↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓
    console.log('--- Data to be saved (newItem) before .save(): ---');
    console.log(JSON.stringify(newItem, null, 2)); // แสดงผล object newItem แบบสวยงามเพื่อดูโครงสร้าง
    //   ↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑
    //   ↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑

    await newItem.save();

    res.status(201).json({ message: 'เพิ่มรายการในคำสั่งซื้อสำเร็จ', data: newItem });
  } catch (error) {
    console.error('Error creating order item:', error); // เพิ่ม log error เพื่อช่วย debug
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการเพิ่มรายการ', error: error.message });
  }
});

// ✅ [GET] /api/order-item
// ดึงรายการสินค้าทั้งหมด หรือกรองตาม order_id ด้วย query param `?order_id= ObjectId ของ Order`
// เช่น: /api/order-item?order_id=60c72b2f9b1e8a3f9c8b4567
// ตอบกลับ: รายการสินค้าในออเดอร์ (พร้อมชื่อและราคาสินค้า, รหัสและสถานะออเดอร์)
router.get('/', async (req, res) => {
  try {
    const query = {};
    // แก้ไขการ query order_id ให้ตรงกับ ObjectId (ถ้า order_id ใน OrderItemSchema คือ ObjectId)
    if (req.query.order_id) { // เปลี่ยนจาก req.query.order เป็น req.query.order_id เพื่อความชัดเจน
      query.order_id = req.query.order_id;
    }

    const items = await OrderItem.find(query)
      .populate({
        path: 'product_id',
        select: 'name price' // ✅ แสดงชื่อและราคาสินค้า
      })
      .populate({
        path: 'order_id',    // สมมติว่า order_id ใน OrderItemSchema ref ไปที่ Order model
        select: 'order_id total_amount status' // ✅ แสดงข้อมูลคำสั่งซื้อเบื้องต้น
      });

    res.json(items);
  } catch (error) {
    console.error('Error fetching order items:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูล', error: error.message });
  }
});

// ✅ [GET] /api/order-item/:id
// ดึงรายการสินค้าเดี่ยวด้วย ID ของ OrderItem
// ตอบกลับ: รายละเอียดสินค้าในออเดอร์ พร้อมข้อมูลเมนูและสถานะออเดอร์
router.get('/:id', async (req, res) => {
  try {
    const item = await OrderItem.findById(req.params.id)
      .populate({ path: 'product_id', select: 'name price' })
      .populate({ path: 'order_id', select: 'order_id total_amount status' });

    if (!item) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json(item);
  } catch (error) {
    console.error('Error fetching order item by ID:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลรายการ', error: error.message });
  }
});

// ✅ [DELETE] /api/order-item/:id
// ลบรายการสินค้าในคำสั่งซื้อด้วย ID ของ OrderItem
// ตอบกลับ: ข้อความยืนยันการลบ
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await OrderItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'ไม่พบรายการนี้' });
    res.json({ message: 'ลบรายการสำเร็จ' });
  } catch (error) {
    console.error('Error deleting order item:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการลบรายการ', error: error.message });
  }
});

module.exports = router;