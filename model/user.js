const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Counter = require('./counter');

const UserSchema = new mongoose.Schema({
  user_id: {type: String,unique: true,},
  name: { type: String, required: [true, 'กรุณาระบุชื่อ'] },
  email: { type: String, required: [true, 'กรุณาระบุอีเมล'], unique: true },
  phone: { type: String, required: [true, 'กรุณาระบุเบอร์โทรศัพท์'] },
  password: { type: String, required: [true, 'กรุณาระบุรหัสผ่าน'] },
    }, { timestamps: true });
    // ตั้ง user_id แบบอัตโนมัติ
UserSchema.pre('save', async function (next) {
    const user = this;
    try {
        // สร้าง user_id ใหม่ถ้ายังไม่มี
        if (!user.user_id) {
        const counter = await Counter.findOneAndUpdate(
            { id: 'user_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
        );
        const newId = `USER${String(counter.seq).padStart(3, '0')}`;
        user.user_id = newId;
        }
        // hash password ถ้ามีการเปลี่ยน
        if (user.isModified('password')) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(user.password, salt);
        }
        next();
    } catch (err) {
        next(err);
    }
});
    // เพิ่มเมธอดตรวจสอบรหัสผ่านให้ schema
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
    };

module.exports = mongoose.model('User', UserSchema);

