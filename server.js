const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
const path = require('path'); 
require('dotenv').config(); 

const app = express();
connectDB(); // เชื่อมต่อ MongoDB

// Routes
const orderRoutes = require('./routes/order');
const orderItemRoutes = require('./routes/orderItem'); 
const categoryRoutes = require('./routes/categories');
const customizationRoutes = require('./routes/customization');
const productRoutes = require('./routes/product');
const paymentRoutes = require('./routes/payment');
const userRoutes = require('./routes/user');

// เพิ่ม import route cart
const cartRoutes = require('./routes/cart');

app.use(express.json()); 
app.use(cors());

// ให้ Express เสิร์ฟไฟล์ static จากโฟลเดอร์ public (เช่น style.css)
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'home.html'));
});

// Use routes
app.use('/api/order', orderRoutes);
app.use('/api/orderItem', orderItemRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/customization', customizationRoutes);
app.use('/api/product', productRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/user', userRoutes);

app.use('/api/cart', cartRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
