const mongoose = require('mongoose');

// สร้าง Schema สำหรับเก็บตัวนับลำดับ (Sequence) เพื่อใช้สร้าง primary key อัตโนมัติ
const counterSchema = new mongoose.Schema({
  id: { 
    type: String, 
    required: true 
  }, // ตัวระบุประเภทของ counter เช่น 'order_id', 'payment_id' เป็นต้น

  seq: { 
    type: Number, 
    default: 0 
  } // ค่าลำดับปัจจุบัน เริ่มต้นที่ 0
});

// ส่งออกโมเดล Counter เพื่อใช้ในโมเดลอื่นๆ ในการเพิ่มลำดับอัตโนมัติ
module.exports = mongoose.model('Counter', counterSchema);
