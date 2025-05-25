const mongoose = require('mongoose'); // นำเข้า mongoose สำหรับเชื่อมต่อ MongoDB
const bcrypt = require('bcrypt');     // ใช้สำหรับเข้ารหัสรหัสผ่าน
const Counter = require('./counter'); // นำเข้า Counter สำหรับสร้างรหัสอัตโนมัติ

/// สร้าง Schema สำหรับเก็บข้อมูลผู้ใช้ ///
const UserSchema = new mongoose.Schema({
  user_id: { 
    type: String, 
    unique: true 
  }, // รหัสผู้ใช้ เช่น USER001 (ไม่ซ้ำกัน)

  name: { 
    type: String, 
    required: [true, 'กรุณาระบุชื่อ'] 
  }, // ชื่อผู้ใช้

  email: { 
    type: String, 
    required: [true, 'กรุณาระบุอีเมล'], 
    unique: true 
  }, // อีเมล (ต้องไม่ซ้ำ)

  phone: { 
    type: String, 
    required: [true, 'กรุณาระบุเบอร์โทรศัพท์'] 
  }, // เบอร์โทรศัพท์

  password: { 
    type: String, 
    required: [true, 'กรุณาระบุรหัสผ่าน'] 
  } // รหัสผ่าน (จะถูกเข้ารหัสก่อนบันทึก)
}, { timestamps: true }); // เปิดใช้ createdAt และ updatedAt อัตโนมัติ

//  pre-save hook: ทำงานก่อนบันทึกข้อมูลผู้ใช้
UserSchema.pre('save', async function (next) {
  const user = this;
  try {
    // ถ้ายังไม่มี user_id ให้สร้างอัตโนมัติ เช่น USER001
    if (!user.user_id) {
      const counter = await Counter.findOneAndUpdate(
        { id: 'user_id' },        // ค้นหา counter ตาม id
        { $inc: { seq: 1 } },     // เพิ่มลำดับขึ้น 1
        { new: true, upsert: true } // ถ้ายังไม่มีให้สร้างใหม่
      );
      const newId = `USER${String(counter.seq).padStart(3, '0')}`; // สร้าง user_id เช่น USER001
      user.user_id = newId;
    }

    // ถ้ามีการเปลี่ยนรหัสผ่าน ให้ทำการ hash ก่อนเก็บ
    if (user.isModified('password')) {
      const salt = await bcrypt.genSalt(10); // สร้าง salt
      user.password = await bcrypt.hash(user.password, salt); // เข้ารหัส password
    }

    next(); // ดำเนินการต่อ
  } catch (err) {
    next(err); // ส่ง error ให้ middleware ถัดไป
  }
});

// เพิ่มเมธอดตรวจสอบรหัสผ่าน ว่า input ที่กรอกมา ตรงกับรหัสผ่านที่ hash แล้วหรือไม่
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password); // เปรียบเทียบรหัสผ่านที่กรอกกับรหัสผ่านที่เก็บ
};

// ส่งออกโมเดล User เพื่อใช้งานในระบบ
module.exports = mongoose.model('User', UserSchema);
