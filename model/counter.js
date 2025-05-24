const mongoose = require('mongoose');

//สร้างเพื่อให้รัน primary key อัตโนมัติ
const counterSchema = new mongoose.Schema({
  id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});
module.exports = mongoose.model('Counter', counterSchema);
