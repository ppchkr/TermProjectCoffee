const express = require('express');
const router = express.Router();
const Category = require('../model/categories');

// ✅ [POST] /api/category
// เพิ่มหมวดหมู่ใหม่
// รับข้อมูล: { name, description }
// ตรวจสอบชื่อซ้ำก่อนบันทึก
// ตอบกลับ: ข้อมูลหมวดหมู่ที่เพิ่ม (ไม่รวม createdAt, updatedAt)
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;

    const existing = await Category.findOne({ name });
    if (existing) {
      return res.status(400).json({ message: 'ชื่อหมวดหมู่ซ้ำแล้ว' });
    }

    const newCategory = new Category({ name, description });
    await newCategory.save();

    const result = newCategory.toObject();
    delete result.createdAt;
    
    delete result.updatedAt;

    res.status(201).json({ message: 'เพิ่มหมวดหมู่สำเร็จ', data: result });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [GET] /api/category
// ดึงหมวดหมู่ทั้งหมดเรียงจากล่าสุด → เก่าสุด
// ตอบกลับ: รายการหมวดหมู่ทั้งหมด (ไม่มี createdAt, updatedAt)
router.get('/', async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });

    const result = categories.map(c => {
      const obj = c.toObject();
      delete obj.createdAt;
      delete obj.updatedAt;
      return obj;
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'ดึงข้อมูลไม่สำเร็จ', error: err.message });
  }
});


// ✅ [GET] /api/category/byid/:category_id
// ดึงข้อมูลหมวดหมู่เฉพาะตาม category_id
// พารามิเตอร์: category_id
// ตอบกลับ: ข้อมูลหมวดหมู่ (ไม่รวม createdAt, updatedAt)
router.get('/byid/:category_id', async (req, res) => {
  try {
    const category = await Category.findOne({ category_id: req.params.category_id });
    if (!category) return res.status(404).json({ message: 'ไม่พบหมวดหมู่' });

    const result = category.toObject();
    delete result.createdAt;
    delete result.updatedAt;

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [PUT] /api/category/byid/:category_id
// แก้ไขหมวดหมู่ตาม category_id
// รับข้อมูล: { name, description }
// ตอบกลับ: ข้อมูลที่อัปเดตแล้ว (ไม่รวม createdAt, updatedAt)
router.put('/byid/:category_id', async (req, res) => {
  try {
    const { name, description } = req.body;

    const updated = await Category.findOneAndUpdate(
      { category_id: req.params.category_id },
      { name, description },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'ไม่พบหมวดหมู่' });

    const result = updated.toObject();
    delete result.createdAt;
    delete result.updatedAt;

    res.json({ message: 'อัปเดตสำเร็จ', data: result });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [DELETE] /api/category/byid/:category_id
// ลบหมวดหมู่ตาม category_id
// ตอบกลับ: ข้อความยืนยันการลบ
router.delete('/byid/:category_id', async (req, res) => {
  try {
    const deleted = await Category.findOneAndDelete({ category_id: req.params.category_id });
    if (!deleted) return res.status(404).json({ message: 'ไม่พบหมวดหมู่' });

    res.json({ message: 'ลบสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});

module.exports = router;
