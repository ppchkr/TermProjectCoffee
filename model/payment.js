const mongoose = require('mongoose'); // นำเข้า mongoose สำหรับเชื่อมต่อกับ MongoDB
const Counter = require('./counter'); // นำเข้า counter สำหรับใช้สร้างรหัสรันอัตโนมัติ

// สร้าง Schema สำหรับข้อมูลการชำระเงิน (Payment)
const PaymentSchema = new mongoose.Schema({
  payment_id: { type: String, unique: true }, // รหัสการชำระเงิน เช่น PAY001 (ต้องไม่ซ้ำกัน)

  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  }, // อ้างอิงคำสั่งซื้อที่เกี่ยวข้อง (ใช้ _id ของ Order)

  amount: {
    type: Number,
    required: [true, 'กรุณาระบุจำนวนเงิน']
  }, // จำนวนเงินที่ชำระ

  payment_method: {
    type: String,
    // แก้ไข: เพิ่ม 'promptpay' เข้าไปในรายการ enum
    enum: ['qr', 'credit_card', 'bank_transfer', 'cash', 'QR code', 'promptpay'],
    required: [true, 'กรุณาระบุวิธีการชำระเงิน']
  }, // วิธีการชำระเงิน (จำกัดเฉพาะตัวเลือกที่กำหนดไว้)

  status: {
    type: String,
    enum: ['รอดำเนินการ', 'เสร็จสมบูรณ์', 'ล้มเหลว', 'รอดำเนินการชำระเงิน'], // เพิ่ม 'รอดำเนินการชำระเงิน' ให้สอดคล้องกับ order.js (ถ้าจำเป็น) หรือคงเดิมถ้า 'รอดำเนินการ' ครอบคลุมแล้ว
    default: 'รอดำเนินการ' // หรือ 'รอดำเนินการชำระเงิน' ถ้าต้องการให้เป็น default สำหรับ payment ที่ยังไม่จ่าย
  }, // สถานะของการชำระเงิน

  paid_at: {
    type: Date
  } // วันที่และเวลาที่ทำการชำระเงิน
}, { timestamps: true }); // เปิดใช้ createdAt และ updatedAt อัตโนมัติ

// Hook ที่ทำงานก่อนบันทึกข้อมูล (pre-save)
// ใช้สร้าง payment_id อัตโนมัติ เช่น PAY001, PAY002,...
PaymentSchema.pre('save', async function (next) {
  if (this.payment_id) return next(); // ถ้ามี payment_id อยู่แล้วให้ข้ามไป

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'payment_id' },      // ค้นหา counter ที่ id เป็น 'payment_id'
      { $inc: { seq: 1 } },      // เพิ่มค่าลำดับ (seq) ทีละ 1
      { new: true, upsert: true } // ถ้ายังไม่มีให้สร้างใหม่ (upsert) และคืนค่าใหม่
    );

    // สร้าง payment_id เช่น PAY001, PAY002 โดยเติม 0 ด้านหน้าให้ครบ 3 หลัก
    this.payment_id = `PAY${String(counter.seq).padStart(3, '0')}`;

    next(); // ดำเนินการต่อไป
  } catch (err) {
    next(err); // ถ้าเกิดข้อผิดพลาด ส่ง error ไปยัง middleware ถัดไป
  }
});

// ส่งออกโมเดล Payment สำหรับใช้งานในระบบ
module.exports = mongoose.model('Payment', PaymentSchema);