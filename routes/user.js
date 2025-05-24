const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
require('dotenv').config();

const User = require('../model/user');
const bcrypt = require('bcrypt');

// ✅ [POST] /api/user/register
// ลงทะเบียนผู้ใช้ใหม่
// รับข้อมูล: { name, email, phone, password }
// ตรวจสอบรูปแบบอีเมล, ความยาวรหัสผ่าน และอีเมลซ้ำ
// ตอบกลับ: ข้อความยืนยันการลงทะเบียน
router.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'รูปแบบอีเมลไม่ถูกต้อง' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร' });
  }

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'อีเมลนี้ถูกใช้งานแล้ว' });
    }

    const newUser = new User({ name, email, phone, password });
    await newUser.save();

    res.status(201).json({ message: 'ลงทะเบียนสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});


// ✅ [POST] /api/user/login
// เข้าสู่ระบบผู้ใช้
// รับข้อมูล: { email, password }
// ตรวจสอบ email และ password จากฐานข้อมูล
// ตอบกลับ: JWT token ถ้าเข้าสู่ระบบสำเร็จ
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'รูปแบบอีเมลไม่ถูกต้อง' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'ไม่พบผู้ใช้งานนี้' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'รหัสผ่านไม่ถูกต้อง' });

    const token = jwt.sign(
      { id: user._id, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ message: 'เข้าสู่ระบบสำเร็จ', token });
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});

function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'ไม่ได้รับ token' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'token ไม่ถูกต้องหรือหมดอายุ' });
    req.user = user;
    next();
  });
}


// ✅ [GET] /api/user/profile
// ดูโปรไฟล์ผู้ใช้ที่เข้าสู่ระบบ
// ต้องแนบ Authorization: Bearer <token>
// ตอบกลับ: ข้อมูลผู้ใช้ (ไม่รวม password)
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'ไม่พบผู้ใช้' });

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
});

module.exports = router;
