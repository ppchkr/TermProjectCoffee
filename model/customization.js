const mongoose = require('mongoose'); // ใช้เชื่อมต่อ MongoDB
const Counter = require('./counter'); // ใช้สำหรับสร้างรหัสอัตโนมัติ

//  Schema ย่อยสำหรับ option แต่ละตัว 
const OptionSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  }, // ชื่อของตัวเลือก เช่น "เพิ่มช็อต"

  price: { 
    type: Number, 
    required: true 
  } // ราคาของตัวเลือกนั้น เช่น 10 บาท
});

//  Schema หลักสำหรับ Customization เช่น "ท็อปปิ้ง", "ระดับความหวาน"
const CustomizationSchema = new mongoose.Schema({
  customization_id: { 
    type: String, 
    unique: true 
  }, // รหัส Customization เช่น CUSTM001

  type: { 
    type: String, 
    required: true 
  }, // ประเภทของ Customization เช่น "ขนาด", "ท็อปปิ้ง"

  options: [OptionSchema], 
  //  รองรับหลาย option 

  active: { 
    type: Boolean, 
    default: true 
  } // ใช้ควบคุมว่าจะแสดงให้เลือกหรือไม่
}, { timestamps: true }); // สร้าง createdAt และ updatedAt ให้อัตโนมัติ

//  pre-save hook: สร้าง customization_id อัตโนมัติ เช่น CUSTM001
CustomizationSchema.pre('save', async function (next) {
  if (this.customization_id) return next(); // ถ้ามีอยู่แล้ว ไม่ต้องทำอะไร

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'customization_id' },      // ใช้ key 'customization_id'
      { $inc: { seq: 1 } },            // เพิ่มเลขลำดับ
      { new: true, upsert: true }      // สร้างใหม่หากยังไม่มี
    );
    this.customization_id = `CUSTM${String(counter.seq).padStart(3, '0')}`; // สร้างรหัส เช่น CUSTM001
    next();
  } catch (err) {
    next(err); // ถ้ามี error ส่งไปให้ middleware ถัดไป
  }
});

//  ส่งออกโมเดล Customization เพื่อนำไปใช้งาน
module.exports = mongoose.model('Customization', CustomizationSchema);
