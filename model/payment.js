const mongoose = require('mongoose');
const Counter = require('./counter');

const PaymentSchema = new mongoose.Schema({
  payment_id: {type: String,unique: true,},
  order_id: {type: mongoose.Schema.Types.ObjectId,ref: 'Order',required: true},
  amount: {type: Number,required: [true, 'กรุณาระบุจำนวนเงิน']},
  payment_method: {type: String,enum: ['qr', 'credit_card', 'bank_transfer', 'cash', 'QR code'],required: [true, 'กรุณาระบุวิธีการชำระเงิน']},
  status: {type: String,enum: ['รอดำเนินการ', 'เสร็จสมบูรณ์', 'ล้มเหลว'],default: 'รอดำเนินการ'},
  paid_at: {type: Date}
}, { timestamps: true });
    // ✅ สร้าง payment_id อัตโนมัติ เช่น PAY001
PaymentSchema.pre('save', async function (next) {
  if (this.payment_id) return next();

  try {
    const counter = await Counter.findOneAndUpdate(
      { id: 'payment_id' },{ $inc: { seq: 1 } },{ new: true, upsert: true }
    );
    this.payment_id = `PAY${String(counter.seq).padStart(3, '0')}`;
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('Payment', PaymentSchema);