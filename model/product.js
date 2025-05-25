const mongoose = require('mongoose'); // นำเข้า mongoose สำหรับใช้งานกับ MongoDB
const Counter = require('./counter'); // นำเข้า Counter สำหรับสร้างรหัสอัตโนมัติ

/// สร้าง Schema สำหรับเก็บข้อมูลสินค้า ///
const ProductSchema = new mongoose.Schema({
  product_id: { 
    type: String, 
    unique: true 
  }, // รหัสสินค้า เช่น PROD001 (ไม่ซ้ำกัน)

  name: { 
    type: String, 
    required: true 
  }, // ชื่อสินค้า (จำเป็นต้องมี)

  price: { 
    type: Number, 
    required: true 
  }, // ราคาสินค้า (จำเป็นต้องมี)

  description: { 
    type: String 
  }, // รายละเอียดสินค้า (ไม่บังคับ)

  category: { 
    type: String, 
    required: true 
  }, // หมวดหมู่ของสินค้า (จำเป็นต้องมี)

  stock: { 
    type: Number, 
    default: 0 
  }, // จำนวนสินค้าคงเหลือในสต็อก (เริ่มต้นเป็น 0)

  image: { 
    type: String 
  } // URL รูปภาพของสินค้า (ไม่บังคับ)
}, { timestamps: true }); // เปิดใช้งาน createdAt และ updatedAt อัตโนมัติ

//  pre-save hook สำหรับสร้าง product_id อัตโนมัติ เช่น PROD001
ProductSchema.pre('save', async function (next) {
  if (this.product_id) return next(); // ถ้ามี product_id อยู่แล้วให้ข้ามการสร้าง

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'product_id' },       // หา counter ที่ใช้สำหรับ product_id
      { $inc: { seq: 1 } },       // เพิ่มค่าลำดับขึ้น 1
      { new: true, upsert: true } // ถ้ายังไม่มีให้สร้างใหม่ (upsert)
    );

    // สร้างรหัสสินค้า เช่น PROD001, PROD002 โดยเติมเลข 0 ด้านหน้าให้ครบ 3 หลัก
    this.product_id = `PROD${String(counter.seq).padStart(3, '0')}`;
    next(); // ดำเนินการต่อ
  } catch (err) {
    next(err); // ถ้ามีข้อผิดพลาด ส่งต่อให้ middleware ถัดไป
  }
});

// ส่งออกโมเดล Product เพื่อให้ใช้งานในส่วนอื่นของระบบ
module.exports = mongoose.model('Product', ProductSchema);
