const express = require('express');
const router = express.Router();

// นำเข้าโมเดลสำหรับ Order, Product, OrderItem และ Payment
const Order = require('../model/order'); // ตรวจสอบ path ของ model ให้ถูกต้อง
const Product = require('../model/product'); // ตรวจสอบ path ของ model ให้ถูกต้อง
const OrderItem = require('../model/orderItem'); // ตรวจสอบ path ของ model ให้ถูกต้อง (Schema นี้ควรมี options: Object)
const Payment = require('../model/payment'); // ตรวจสอบ path ของ model ให้ถูกต้อง

// สร้างคำสั่งซื้อใหม่ (รวมการชำระเงินและตัดสต็อก)
router.post('/', async (req, res) => {
  try {
    const { cart, paymentMethod, total: frontendTotal, timestamp: frontendTimestamp } = req.body;

    // 1. ตรวจสอบว่ามีข้อมูลตะกร้าสินค้าส่งมาหรือไม่
    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      return res.status(400).json({ message: 'ข้อมูลตะกร้าสินค้าไม่ถูกต้อง' });
    }

    console.log('Received cart data from frontend (in /api/order):', JSON.stringify(cart, null, 2));

    // 2. ประมวลผลสินค้าแต่ละรายการในตะกร้า
    const processedItems = [];
    let total_amount = 0;

    for (const cartItem of cart) {
      const coffeeInfo = cartItem.coffee;

      // ตรวจสอบว่ามีข้อมูลสินค้าในแต่ละรายการหรือไม่
      if (!coffeeInfo || !coffeeInfo.id) {
        return res.status(400).json({ message: 'ข้อมูลสินค้าไม่ถูกต้องในตะกร้า' });
      }

      // ค้นหาสินค้าในฐานข้อมูลด้วย product_code หรือชื่อ
      // (ใน frontend คุณใช้ coffeeInfo.id ซึ่งน่าจะตรงกับ product_code ใน model Product)
      let product = await Product.findOne({ product_code: coffeeInfo.id });
      if (!product) {
        // หาก frontend ส่งชื่อมาด้วย อาจจะใช้ชื่อเป็น fallback หรือตามการออกแบบของคุณ
        product = await Product.findOne({ name: coffeeInfo.name });
      }

      // หากไม่พบสินค้า แจ้ง error
      if (!product) {
        return res.status(400).json({ message: `ไม่พบสินค้า: ${coffeeInfo.name || coffeeInfo.id}` });
      }

      const quantity = cartItem.quantity || 1;
      if (isNaN(quantity) || quantity <= 0) {
        return res.status(400).json({ message: `จำนวนสินค้าไม่ถูกต้องสำหรับ ${product.name}` });
      }

      // ตรวจสอบว่าสินค้ามีสต็อกเพียงพอหรือไม่
      if (product.stock < quantity) {
        return res.status(400).json({
          message: `สินค้า "${product.name}" มีไม่เพียงพอในสต็อก (เหลือ ${product.stock} ชิ้น)`
        });
      }

      // คำนวณราคาโดยรวมตาม option เช่น เย็น, เพิ่ม shot
      const basePrice = product.price;
      let extraCost = 0;
      const optionsFromCart = cartItem.options || {}; // ดึง options จาก cartItem

      // ตัวอย่างการคำนวณ extraCost (ปรับตาม logic ของคุณ)
      if (optionsFromCart.temperature === 'cold') extraCost += 10;
      if (optionsFromCart.temperature === 'blend') extraCost += 15; // ถ้ามีปั่น
      if (optionsFromCart.shot === '1') extraCost += 10;
      else if (optionsFromCart.shot === '2') extraCost += 20;

      const finalPricePerItem = basePrice + extraCost;
      const subtotal = finalPricePerItem * quantity;
      total_amount += subtotal;

      // เก็บข้อมูลรายการสินค้าเพื่อใช้สร้างเอกสารต่อไป
      processedItems.push({
        product_id: product._id,    // ObjectId ของสินค้า
        menu_name: product.name,    // ชื่อสินค้าจาก database
        price_per_item: finalPricePerItem, // ราคาต่อหน่วย (รวม options)
        quantity,
        subtotal,
        options: optionsFromCart    // <<<< [แก้ไขจุดที่ 1] เพิ่ม options ที่ดึงมาจาก cartItem เข้าไปใน processedItems
      });
    }

    // 3. สร้างเอกสาร Order หลัก
    const newOrder = new Order({
      items_summary: processedItems.map(p => ({ // สรุปรายการคร่าวๆ สำหรับ Order document (อาจไม่จำเป็นถ้ามี OrderItem แยก)
        product_name: p.menu_name,
        quantity: p.quantity,
        price_paid: p.price_per_item // ราคาที่จ่ายต่อหน่วยสำหรับรายการนั้น
      })),
      total_amount, // ยอดรวมทั้งหมดที่คำนวณจาก backend
      status: 'รอดำเนินการ', // สถานะเริ่มต้นของ Order
      order_time: new Date(frontendTimestamp || Date.now()), // เวลาสั่งซื้อ
      payment_method_selected: paymentMethod // วิธีการชำระเงินที่เลือก
    });

    await newOrder.save(); // บันทึก Order หลัก

    // 4. สร้าง OrderItem แยกรายการสินค้า (แต่ละชิ้นในตะกร้า)
    const orderItemDocs = []; // เก็บ OrderItem ที่สร้างขึ้น (ถ้าต้องการอ้างอิงภายหลัง)
    for (const pItem of processedItems) { // pItem คือแต่ละ object ใน processedItems
      const orderItem = new OrderItem({
        order_id: newOrder._id,          // ObjectId ของ Order ที่เพิ่งสร้าง
        product_id: pItem.product_id,    // ObjectId ของ Product
        product_name: pItem.menu_name,   // ชื่อสินค้า
        quantity: pItem.quantity,        // จำนวน
        Unit_price: pItem.price_per_item, // ราคาต่อหน่วย (รวม options แล้ว) ที่ใช้ในรายการนี้
        options: pItem.options,          // <<<< [แก้ไขจุดที่ 2] นำ options จาก pItem (ที่มาจาก cartItem.options) มาใส่
        status: 'รอดำเนินการ'            // สถานะเริ่มต้นของ OrderItem
      });

      await orderItem.save(); // บันทึก OrderItem แต่ละชิ้น
      orderItemDocs.push(orderItem); // เก็บ OrderItem ที่สร้างไว้
    }

    // (ถ้า Order schema ของคุณมี field items ที่เป็น array ของ ObjectId ของ OrderItems ก็สามารถ update newOrder.items ตรงนี้ได้)
    // newOrder.items = orderItemDocs.map(oi => oi._id);
    // await newOrder.save();


    // 5. สร้าง Payment document (บันทึกข้อมูลการชำระเงิน)
    let paymentStatusForRecord = 'รอดำเนินการชำระเงิน';
    let orderFinalStatus = 'รอการชำระเงิน'; // สถานะ Order หลังจากพิจารณาการชำระเงิน

    // ถ้าเป็น cash หรือ promptpay ให้ถือว่าชำระเงินสำเร็จ (ปรับตาม flow จริงของคุณ)
    if (paymentMethod === 'cash' || paymentMethod === 'promptpay') {
      paymentStatusForRecord = 'เสร็จสมบูรณ์';
      orderFinalStatus = 'เสร็จสมบูรณ์'; // อาจจะเป็น 'กำลังเตรียม' ถ้าต้องยืนยันการชำระเงินอีกทอด
    }

    const newPayment = new Payment({
      order_id: newOrder._id,
      amount: newOrder.total_amount,
      payment_method: paymentMethod,
      status: paymentStatusForRecord,
      paid_at: (paymentStatusForRecord === 'เสร็จสมบูรณ์') ? new Date() : null,
    });

    await newPayment.save();

    // อัปเดต Order ให้เชื่อมกับ Payment และปรับสถานะสุดท้ายของ Order
    newOrder.payment_id = newPayment._id;
    newOrder.status = orderFinalStatus;
    await newOrder.save();

    // 6. ตัดสต็อกสินค้าหลังจากยืนยันคำสั่งซื้อ (ถ้าการชำระเงินสำเร็จ หรือ Order อยู่ในสถานะที่ควรตัดสต็อก)
    if (newOrder.status === 'เสร็จสมบูรณ์' || newOrder.status === 'กำลังเตรียม') { // ปรับสถานะตาม flow
      for (const pItem of processedItems) {
        try {
          // ดึงข้อมูลสินค้าล่าสุดอีกครั้งเพื่อความถูกต้องของสต็อก
          const productToUpdate = await Product.findById(pItem.product_id);
          if (productToUpdate) {
            if (productToUpdate.stock >= pItem.quantity) {
              productToUpdate.stock -= pItem.quantity;
              await productToUpdate.save();
            } else {
              // กรณีสต็อกไม่พอ ณ ตอนตัดจริง (อาจเกิด race condition)
              // ควรมีการจัดการที่เหมาะสม เช่น แจ้งผู้ใช้, rollback transaction (ถ้าใช้), หรือเปลี่ยนสถานะ Order
              console.error(`Stock conflict for product ${productToUpdate.name} during order ${newOrder._id}`);
              newOrder.status = 'สต็อกไม่เพียงพอณตอนตัดจริง'; // หรือสถานะอื่นที่สื่อถึงปัญหานี้
              await newOrder.save();
              // อาจจะต้องคืนเงินหรือยกเลิก Payment record ด้วย
              return res.status(409).json({ // Conflict
                message: `สินค้า "${productToUpdate.name}" สต็อกหมดระหว่างการยืนยันคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง`,
                order_id: newOrder._id,
                product_name: productToUpdate.name,
                error_code: 'STOCK_CONFLICT_ON_DEDUCTION'
              });
            }
          }
        } catch (stockError) {
          console.error(`Error updating stock for product ${pItem.product_id} in order ${newOrder._id}:`, stockError);
          // จัดการ error ที่อาจเกิดขึ้นระหว่างการตัดสต็อก
          // อาจจะตั้งค่าสถานะ Order เป็น 'ผิดพลาดในการตัดสต็อก' และแจ้ง admin
           newOrder.status = 'ผิดพลาดในการตัดสต็อก';
           await newOrder.save();
           // ไม่ควร return error ทันทีถ้า order ส่วนอื่นสำเร็จแล้ว แต่อาจจะต้อง log ไว้เพื่อตรวจสอบ
        }
      }
    }

    // 7. ส่งผลลัพธ์คำสั่งซื้อกลับไปที่ Frontend
    const finalOrderDetails = await Order.findById(newOrder._id)
                                        // .populate('payment_id') // ถ้าต้องการข้อมูล payment กลับไปด้วย
                                        // .populate({ path: 'items', model: 'OrderItem', populate: { path: 'product_id', select: 'name' }}); // ถ้าเก็บ OrderItems ใน Order
                                        ;

    res.status(201).json({
      message: `คำสั่งซื้อสถานะ: ${finalOrderDetails.status}`,
      order: {
        id: finalOrderDetails._id,
        order_id_display: finalOrderDetails.order_id, // ถ้าคุณมี order_id ที่เป็น string เช่น ORD001
        total_amount: finalOrderDetails.total_amount,
        status: finalOrderDetails.status,
        payment_status: newPayment.status, // สถานะการชำระเงินจาก payment document
        items: processedItems.map(it => ({ // ส่งรายการสินค้าที่ประมวลผลแล้วกลับไป (รวม options)
          name: it.menu_name,
          quantity: it.quantity,
          price: it.price_per_item,
          options: it.options
        }))
      }
    });

  } catch (err) {
    // กรณีเกิดข้อผิดพลาดอื่น ๆ ในกระบวนการทั้งหมด
    console.error('Critical order creation process error:', err);
    if (!res.headersSent) { // ตรวจสอบว่ายังไม่ได้ส่ง response ใดๆ กลับไปก่อนหน้า
      res.status(500).json({
        message: 'เกิดข้อผิดพลาดร้ายแรงในกระบวนการสร้างคำสั่งซื้อ',
        error: err.message,
        // แสดง stack trace เฉพาะใน development mode เพื่อความปลอดภัย
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
      });
    }
  }
});

// ดึงคำสั่งซื้อทั้งหมดเรียงจากล่าสุด (GET /api/order)
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find().sort({ order_time: -1 })
                              // .populate('payment_id', 'status payment_method') // ตัวอย่างการ populate
                              ;
    res.json(orders);
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ', error: err.message });
  }
});

// ดึงข้อมูลคำสั่งซื้อแบบระบุ ID (GET /api/order/:id)
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
                            // .populate('payment_id')
                            // .populate({ path: 'items', model: 'OrderItem', populate: { path: 'product_id', select: 'name price' }});
                            ;
    if (!order) {
      return res.status(404).json({ message: 'ไม่พบคำสั่งซื้อ' });
    }
    res.json(order);
  } catch (err) {
    console.error(`Error fetching order by ID ${req.params.id}:`, err);
    if (err.name === 'CastError') { // ถ้า ID ที่ส่งมามี format ไม่ถูกต้องสำหรับ ObjectId
      return res.status(400).json({ message: 'รูปแบบ ID ของคำสั่งซื้อไม่ถูกต้อง' });
    }
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลคำสั่งซื้อ', error: err.message });
  }
});

module.exports = router;