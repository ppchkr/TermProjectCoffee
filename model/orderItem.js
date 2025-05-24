const mongoose = require('mongoose');
const Counter = require('./counter');

const OrderItemSchema = new mongoose.Schema({
  order_item_id: { type: Number, unique: true }, 
  order_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true }, 
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true }, 
  product_name: { type: String }, 
  quantity: { type: Number, required: true }, 
  Unit_price: { type: Number, required: true }, 
  status: {type: String,enum: ['รอดำเนินการ', 'กำลังเตรียม', 'พร้อมรับ', 'เสร็จสมบูรณ์'],default: 'รอดำเนินการ'},
}, { timestamps: true });

// ✅ สร้าง order_item_id อัตโนมัติ เช่น ORD001
OrderItemSchema.pre('save', async function (next) {
  if (this.order_item_id) return next();

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'order_item_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
    );
    this.order_item_id = counter.seq;
    next();
  } catch (err) {
    next(err); 
  }
});

module.exports = mongoose.model('OrderItem', OrderItemSchema);