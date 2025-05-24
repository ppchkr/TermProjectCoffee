const express = require('express');
const router = express.Router();
const Product = require('../model/product'); 


// ✅ [POST] /api/product
// เพิ่มสินค้าใหม่เข้าระบบ
// รับข้อมูล: { name, price, description, category, stock, image }
// ตอบกลับ: ข้อมูลสินค้าที่เพิ่มสำเร็จ
router.post('/', async (req, res) => {
  try {
    const { name, price, description, category, stock, image } = req.body;

    const newProduct = new Product({
      name,
      price,
      description,
      category,
      stock,
      image,
    });

    await newProduct.save();
    res.status(201).json({ message: 'เพิ่มสินค้าสำเร็จ', data: newProduct });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [GET] /api/product
// ดึงสินค้าทั้งหมดจากระบบ
// ตอบกลับ: รายการสินค้า array ทั้งหมด
router.get('/', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [GET] /api/product/:product_id
// ดึงข้อมูลสินค้ารายการเดียวจาก product_id
// พารามิเตอร์: product_id (เช่น PRD001)
// ตอบกลับ: ข้อมูลสินค้านั้นๆ
router.get('/:product_id', async (req, res) => {
  try {
    const product = await Product.findOne({ product_id: req.params.product_id });
    if (!product) return res.status(404).json({ message: 'ไม่พบสินค้า' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [PUT] /api/product/:product_id
// แก้ไขข้อมูลสินค้า
// รับข้อมูล: { name, price, description, category, stock, image }
// ตอบกลับ: ข้อมูลสินค้าที่แก้ไขแล้ว
router.put('/:product_id', async (req, res) => {
  try {
    const { name, price, description, category, stock, image } = req.body;

    const updated = await Product.findOneAndUpdate(
      { product_id: req.params.product_id },
      { name, price, description, category, stock, image },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: 'ไม่พบสินค้า' });

    res.json({ message: 'อัปเดตสำเร็จ', data: updated });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [DELETE] /api/product/:product_id
// ลบสินค้าจากระบบโดยใช้ product_id
// ตอบกลับ: ข้อความยืนยันการลบ
router.delete('/:product_id', async (req, res) => {
  try {
    const deleted = await Product.findOneAndDelete({ product_id: req.params.product_id });
    if (!deleted) return res.status(404).json({ message: 'ไม่พบสินค้า' });

    res.json({ message: 'ลบสินค้าสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});

module.exports = router;
