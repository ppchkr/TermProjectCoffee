const mongoose = require('mongoose');
const Counter = require('./counter'); // ใช้สำหรับสร้างเลข running ของ order_id

// สร้าง Schema สำหรับ Order
const OrderSchema = new mongoose.Schema({
  // รหัสคำสั่งซื้อ เช่น ORD001 (จะสร้างอัตโนมัติใน pre-save hook)
  order_id: { type: String, unique: true },

  // รายการสินค้าในคำสั่งซื้อนี้ (สามารถมีหลายรายการ)
  items: [
    {
      // อ้างอิงถึง Product โดยใช้ ObjectId 
      product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },

      // รายละเอียดของเมนูที่สั่ง
      menu_name: String,  // ชื่อเมนู
      price: Number,      // ราคาต่อหน่วย
      qty: Number,        // จำนวนที่สั่ง
      subtotal: Number,   // ยอดรวมของรายการนี้ (price * qty)

      // รายการปรับแต่ง เช่น เพิ่มชีส ไม่ใส่หอมใหญ่ ฯลฯ
      customizations: [
        {
          type: { type: String, required: true },  // ประเภทของการปรับแต่ง เช่น 'ท็อปปิ้ง'
          option: { type: String, required: true } // ตัวเลือกที่เลือก เช่น 'เพิ่มชีส'
        }
      ]
    }
  ],

  // ราคารวมทั้งหมดของคำสั่งซื้อนี้
  total_amount: { type: Number, required: true },

  // สถานะของคำสั่งซื้อ (กำหนดค่าที่เลือกได้ไว้ล่วงหน้า)
  status: {
    type: String,
    enum: ['รอดำเนินการ', 'กำลังเตรียม', 'พร้อมรับ', 'เสร็จสมบูรณ์'],
    default: 'รอดำเนินการ'
  },

  // เวลาที่มีการสั่งซื้อ (ตั้งค่าอัตโนมัติเป็นเวลาปัจจุบัน)
  order_time: { type: Date, default: Date.now },

  // เชื่อมโยงกับการชำระเงิน (payment_id จะอ้างถึง Payment)
  payment_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' }

}, { timestamps: true }); // เพิ่ม createdAt และ updatedAt อัตโนมัติ

// ---------- pre-save Hook ----------
// ก่อนจะบันทึก Order ให้สร้างรหัส order_id แบบอัตโนมัติ เช่น ORD001, ORD002
OrderSchema.pre('save', async function (next) {
  // ถ้ามี order_id อยู่แล้ว (เช่น กำลังแก้ไขคำสั่งซื้อ) ให้ข้าม
  if (this.order_id) return next();

  try {
    // หาเอกสาร counter ที่ใช้เก็บเลขลำดับล่าสุด และเพิ่ม seq ทีละ 1
    const counter = await Counter.findOneAndUpdate(
      { id: 'order_id' },         // ใช้ id นี้แยกเลขลำดับของ order โดยเฉพาะ
      { $inc: { seq: 1 } },       // เพิ่มค่า seq ทีละ 1
      { new: true, upsert: true } // สร้างเอกสารใหม่ถ้ายังไม่มี
    );

    // สร้าง order_id ในรูปแบบ ORD + ลำดับ เช่น ORD001
    this.order_id = `ORD${String(counter.seq).padStart(3, '0')}`;
    next();
  } catch (err) {
    next(err); // ส่ง error ไปให้ Express handle ต่อ
  }
});

// ส่งออกโมเดล Order ให้เรียกใช้ได้ในไฟล์อื่น
module.exports = mongoose.model('Order', OrderSchema);
