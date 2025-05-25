const express = require('express');
const router = express.Router();
const CartItem = require('../model/CartItem');  // ต้องมีไฟล์ model ด้วย

router.post('/save', async (req, res) => {
  const cart = req.body.cart;

  if (!cart || !Array.isArray(cart)) {
    return res.status(400).json({ message: 'ข้อมูลตะกร้าสินค้าไม่ถูกต้อง' });
  }

  try {
    for (const item of cart) {
      const newItem = new CartItem(item);
      await newItem.save();
    }
    res.status(200).json({ message: 'บันทึกข้อมูลตะกร้าสินค้าสำเร็จ' });
  } catch (error) {
    console.error('Error saving cart:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' });
  }
});

module.exports = router;
