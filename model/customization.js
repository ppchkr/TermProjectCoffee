const mongoose = require('mongoose');
const Counter = require('./counter');

const OptionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true }
});

const CustomizationSchema = new mongoose.Schema({
  customization_id: { type: String, unique: true },
  type: { type: String, required: true },
  options: [OptionSchema], // ✅ รองรับหลาย option
  active: { type: Boolean, default: true }
}, { timestamps: true });
// ✅ สร้าง customization_id อัตโนมัติ เช่น CUST001
CustomizationSchema.pre('save', async function (next) {
  if (this.customization_id) return next();

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'customization_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
    );
    this.customization_id = `CUSTM${String(counter.seq).padStart(3, '0')}`;
    next();
  } catch (err) {
    next(err); 
  }
});

module.exports = mongoose.model('Customization', CustomizationSchema);