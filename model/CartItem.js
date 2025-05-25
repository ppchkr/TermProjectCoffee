const mongoose = require('mongoose');

// สร้าง Schema สำหรับรายการสินค้าในตะกร้า (CartItem)
const CartItemSchema = new mongoose.Schema({
  coffee: {                // ข้อมูลเมนูเครื่องดื่ม
    id: String,            // รหัสสินค้า
    name: String,          // ชื่อสินค้า
    price: Number,         // ราคาพื้นฐานของสินค้า
    category: String,      // หมวดหมู่ของสินค้า
    img: String            // รูปภาพสินค้า
  },
  options: {               // ตัวเลือกปรับแต่งเครื่องดื่ม
    temperature: String,   // อุณหภูมิ เช่น ร้อน, เย็น
    beans: String,         // ชนิดเมล็ดกาแฟ
    sweetness: String,     // ระดับความหวาน
    shot: String           // จำนวนช็อตกาแฟ
  },
  extraPrice: Number,      // ราคาพิเศษที่เพิ่มจากตัวเลือก (ถ้ามี)
  totalPrice: Number       // ราคารวมทั้งหมดของรายการนี้ (รวมตัวเลือกและราคาพิเศษ)
});

module.exports = mongoose.model('CartItem', CartItemSchema);
