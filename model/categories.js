const mongoose = require('mongoose');
const Counter = require('./counter');

// สร้าง Schema สำหรับ Category
const CategorySchema = new mongoose.Schema({
  category_id: { type: String, unique: true },  // รหัสหมวดหมู่ เช่น CAT001 (ไม่ซ้ำกัน)
  name: { type: String, required: [true, 'กรุณากรอกชื่อหมวดหมู่.'] },  // ชื่อหมวดหมู่ ต้องกรอก
  description: { 
    type: String, 
    required: [true, 'กรุณากรอกคำอธิบาย']  // คำอธิบายหมวดหมู่ ต้องกรอก
  }
}, { timestamps: true });  // เพิ่ม createdAt และ updatedAt ให้อัตโนมัติ

// สร้าง category_id อัตโนมัติก่อนบันทึกข้อมูล
CategorySchema.pre('save', async function (next) {
  const category = this;

  // ถ้ามี category_id อยู่แล้วข้ามไปเลย
  if (category.category_id) return next();

  try {
    // หรัับเพิ่มลำดับเลขใน Counter สำหรับ category_id
    const counter = await Counter.findOneAndUpdate(
      { id: 'category_id' },         // เลือก counter ตาม id 'category_id'
      { $inc: { seq: 1 } },          // เพิ่มค่า seq ทีละ 1
      { new: true, upsert: true }   // สร้างใหม่ถ้ายังไม่มีและคืนค่าใหม่
    );

    // กำหนด category_id ในรูปแบบ CAT + เลข 3 หลัก เช่น CAT001
    category.category_id = `CAT${String(counter.seq).padStart(3, '0')}`;

    next();
  } catch (err) {
    next(err);  // ส่ง error ถ้ามีข้อผิดพลาด
  }
});

module.exports = mongoose.model('Category', CategorySchema);
