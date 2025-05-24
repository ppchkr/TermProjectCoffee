const mongoose = require('mongoose');
const Counter = require('./counter');

const OrderSchema = new mongoose.Schema({
  order_id: {type: String,unique: true},
  //user_id: {type: mongoose.Schema.Types.ObjectId,ref: 'User',required: true},
  items: [
    {
      product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'product' },
      menu_name: String,
      price: Number,
      qty: Number,
      subtotal: Number,
      // ✅ เปลี่ยนจาก [String] → array of object เพื่อรองรับ { type, option }
      customizations: [
        {type: { type: String, required: true },option: { type: String, required: true }}
      ]
}
  ],
  total_amount: {type: Number,required: true},
  status: {type: String,enum: ['รอดำเนินการ', 'กำลังเตรียม', 'พร้อมรับ', 'เสร็จสมบูรณ์'],default: 'รอดำเนินการ'},
  order_time: {type: Date,default: Date.now},
  payment_id: {type: mongoose.Schema.Types.ObjectId,ref: 'payment'}
}, { timestamps: true });
    // ✅ สร้าง order_id อัตโนมัติ เช่น ORD001
OrderSchema.pre('save', async function (next) {
  if (this.order_id) return next();

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'order_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
    );
    this.order_id = `ORD${String(counter.seq).padStart(3, '0')}`;
    next();
  } catch (err) {
    next(err); 
  }
});

module.exports = mongoose.model('Order', OrderSchema);
