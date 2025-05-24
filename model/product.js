const mongoose = require('mongoose');
const Counter = require('./counter');

/// สร้าง schema สำหรับ Product ///
const ProductSchema = new mongoose.Schema({
  product_id: {type: String,unique: true },
  name: {type: String,required: true},
  price: {type: Number,required: true},
  description: {type: String},
  category: {type: String, required: true},
  stock: {type: Number,default: 0},
  image: {type: String}
}, { timestamps: true });
    // ✅ สร้าง product_id อัตโนมัติ เช่น PROD001
ProductSchema.pre('save', async function (next) {
    if (this.product_id) return next();

    try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'product_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
    );
    this.product_id = `PROD${String(counter.seq).padStart(3, '0')}`;
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('Product', ProductSchema);
