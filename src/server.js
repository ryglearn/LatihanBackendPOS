import express from 'express'
import dotenv from 'dotenv/config'
import cors from 'cors'
import userRoutes from './routes/userRoutes.js'
import customerRoutes from './routes/customerRoutes.js'
import productRoutes from './routes/productRoutes.js'
import transactionRoutes from './routes/transactionRoutes.js'

const app = express();
const port = process.env.LISTEN_PORT || 3000;

app.use(cors());
app.use(express.json());
app.use('/api/users', userRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/transactions', transactionRoutes);

app.listen(port, ()=>{
    console.log("server up and running at " + port)
});
