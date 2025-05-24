const express = require('express');
const router = express.Router();
const Customization = require('../model/customization');


// ✅ [GET] /api/customization
// ดึงรายการตัวเลือกทั้งหมด (เช่น เพิ่มน้ำตาล, เลือกไซซ์ ฯลฯ)
// ตอบกลับ: array ของ customization objects (ไม่มี createdAt, updatedAt)
router.get('/', async (req, res) => {
  try {
    const all = await Customization.find();
    const result = all.map(item => {
      const obj = item.toObject();
      delete obj.createdAt;
      delete obj.updatedAt;
      return obj;
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
  }
});


// ✅ [POST] /api/customization
// เพิ่มตัวเลือกใหม่สำหรับเมนู เช่น ขนาด, ท็อปปิ้ง ฯลฯ
// รับข้อมูล: { name, type, price }
// ตอบกลับ: รายการที่เพิ่ม (ไม่มี createdAt, updatedAt)
router.post('/', async (req, res) => {
  try {
    const { name, type, price } = req.body;
    const newItem = new Customization({ name, type, price });
    await newItem.save();

    const result = newItem.toObject();
    delete result.createdAt;
    delete result.updatedAt;

    res.status(201).json({ message: 'เพิ่มตัวเลือกสำเร็จ', item: result });
  } catch (err) {
    res.status(400).json({ message: 'เพิ่มไม่สำเร็จ', error: err.message });
  }
});


// ✅ [GET] /api/customization/byid/:customization_id
// ดึงตัวเลือกเมนูเฉพาะรายการตาม customization_id
// ตอบกลับ: object ของ customization (ไม่มี createdAt, updatedAt)
router.get('/byid/:customization_id', async (req, res) => {
  try {
    const item = await Customization.findOne({ customization_id: req.params.customization_id });
    if (!item) return res.status(404).json({ message: 'ไม่พบรายการ' });

    const result = item.toObject();
    delete result.createdAt;
    delete result.updatedAt;

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [PUT] /api/customization/byid/:customization_id
// แก้ไขข้อมูลตัวเลือกเมนูตาม customization_id
// รับข้อมูลใน req.body เช่น { name, type, price }
// ตอบกลับ: ข้อมูลที่แก้ไขแล้ว (ไม่มี createdAt, updatedAt)
router.put('/byid/:customization_id', async (req, res) => {
  try {
    const updated = await Customization.findOneAndUpdate(
      { customization_id: req.params.customization_id },
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'ไม่พบรายการที่จะแก้ไข' });

    const result = updated.toObject();
    delete result.createdAt;
    delete result.updatedAt;

    res.json({ message: 'แก้ไขสำเร็จ', item: result });
  } catch (err) {
    res.status(400).json({ message: 'แก้ไขไม่สำเร็จ', error: err.message });
  }
});


// ✅ [DELETE] /api/customization/byid/:customization_id
// ลบรายการตัวเลือกเมนูตาม customization_id
// ตอบกลับ: ข้อความยืนยันการลบ
router.delete('/byid/:customization_id', async (req, res) => {
  try {
    const deleted = await Customization.findOneAndDelete({ customization_id: req.params.customization_id });
    if (!deleted) return res.status(404).json({ message: 'ไม่พบรายการที่จะลบ' });

    res.json({ message: 'ลบสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: 'ลบไม่สำเร็จ', error: err.message });
  }
});

module.exports = router;
