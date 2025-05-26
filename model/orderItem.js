const mongoose = require('mongoose');
const Counter = require('./counter'); // สำหรับสร้างเลข running ของ order_item_id

// ---------- Schema สำหรับ OrderItem ----------
// เก็บข้อมูลของสินค้าที่อยู่ในคำสั่งซื้อแต่ละชิ้นแยกออกมาเป็นเอกสารของตัวเอง
const OrderItemSchema = new mongoose.Schema({
  // รหัสลำดับของ OrderItem (จะสร้างอัตโนมัติจาก counter)
  order_item_id: { type: Number, unique: true },

  // เชื่อมโยงกับ Order (คำสั่งซื้อ) ที่รายการนี้เป็นของมัน
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },

  // เชื่อมโยงกับสินค้าที่สั่ง (Product)
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },

  // ชื่อสินค้า (สำรองไว้สำหรับแสดงผลหรือเก็บ snapshot ตอนสั่ง)
  product_name: { type: String },

  // จำนวนสินค้าที่สั่ง
  quantity: {
    type: Number,
    required: true
  },

  // ราคาต่อหน่วยของสินค้า ณ เวลาสั่ง
  Unit_price: { // คงชื่อ Unit_price ตามที่คุณใช้ใน schema เดิมและที่เห็นในภาพ database
    type: Number,
    required: true
  },

  // สถานะของรายการสินค้านี้ (แยกจากสถานะของ Order ได้)
  status: {
    type: String,
    enum: ['รอดำเนินการ', 'กำลังเตรียม', 'พร้อมรับ', 'เสร็จสมบูรณ์'],
    default: 'รอดำเนินการ'
  },

  // << ----- START: เพิ่ม field options ----- >>
  options: {
    type: Object // เก็บ options ที่มาจาก frontend เช่น { temperature: "hot", beans: "house", ... }
  }
  // << ----- END: เพิ่ม field options ----- >>

}, { timestamps: true }); // เพิ่ม createdAt, updatedAt อัตโนมัติ

// ---------- pre-save Hook ----------
// ก่อนจะ save ให้สร้าง order_item_id อัตโนมัติแบบรันเลข เช่น 1, 2, 3, ...
OrderItemSchema.pre('save', async function (next) {
  // ถ้ามีอยู่แล้วไม่ต้องสร้างใหม่
  if (this.order_item_id) return next();

  try {
    // เพิ่มเลขลำดับของ order_item_id ทีละ 1
    const counter = await Counter.findOneAndUpdate(
      { id: 'order_item_id' },      // ชื่อ key ของ counter นี้
      { $inc: { seq: 1 } },         // เพิ่มค่าทีละ 1
      { new: true, upsert: true }   // สร้างเอกสารถ้ายังไม่มี
    );

    // กำหนดค่าให้กับ order_item_id
    this.order_item_id = counter.seq;
    next();
  } catch (err) {
    next(err); // หากเกิด error ให้ส่งต่อไปยัง middleware ถัดไป
  }
});

// ส่งออกโมเดล OrderItem ให้ใช้งานได้ในไฟล์อื่น
module.exports = mongoose.model('OrderItem', OrderItemSchema);