const mongoose = require('mongoose');
const Counter = require('./counter');

const CategorySchema = new mongoose.Schema({
  category_id: {type: String,unique: true },
  name: {type: String,required: [true, 'กรุณากรอกชื่อหมวดหมู่.'] },
  description: {type: String,
    required: [true, 'กรุณากรอกคำอธิบาย'] }
}, { timestamps: true }); // เพิ่ม createdAt, updatedAt ให้อัตโนมัติ
    // ✅ สร้าง category_id อัตโนมัติ เช่น CAT001
CategorySchema.pre('save', async function (next) {
  const category = this;
  if (category.category_id) return next();

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'category_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
    );
    category.category_id = `CAT${String(counter.seq).padStart(3, '0')}`;
    next();
  } catch (err) {
    next(err); 
  }
});

module.exports = mongoose.model('Category', CategorySchema);