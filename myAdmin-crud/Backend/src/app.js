
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';

const app = express();

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());


app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);



app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});


export default app;
