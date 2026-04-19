import fs from 'fs';
import path from 'path';
import express, { NextFunction, Request, Response } from 'express';
import RestaurantRouter from './routes/Restaurants/index'
import BarbersRouter from './routes/Barbers';
import UserRouter from './routes/Users/index';
import cors from 'cors';
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import mongoSanitize from 'express-mongo-sanitize'
import xssClean from 'xss-clean';
import cookieParser from 'cookie-parser';
import { AppError } from './utils/AppError';
import { globalHandler } from './controllers/errorHandler.controller';

// import {Morgan} from 'morgan';

import dotenv from 'dotenv';
dotenv.config(); // Load before transporter is created






declare module "express-serve-static-core" {
    interface Request {
      requestTime?: string;
    }
  }


//Global middlewares
const app = express();

// Set security HTTP headers
app.use(helmet());

// Enable CORS with credentials
app.use(cors({
  origin: 'http://localhost:5173', // Your frontend URL
  credentials: true
}));

// Parse cookies BEFORE any of your routes
app.use(cookieParser());

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Rate limiting
const limiter = rateLimit({
  max : 1000,
  windowMs : 60 * 60 * 1000,
  message : 'Too many requests made, please try again later'
});
app.use('/api', limiter);

// Data sanitization against NoSQL query injection
app.use(mongoSanitize({
  onSanitize: ({ req, key }) => {
    // Optionally log or handle sanitized keys
  }
}));

// Data sanitization against XSS
app.use(xssClean());

app.use(express.static(`${__dirname}/public`));


app.use((req, res, next) => {
    req.requestTime = new Date().toISOString();
    next();
});

// ROUTES
app.get('/debug-cookies', (req, res) => {
  res.json(req.cookies);
});

app.use('/api/v1/easy-reservation/barbers', BarbersRouter);
app.use('/api/v1/easy-reservation/restaurants', RestaurantRouter);
app.use('/api/v1/easy-reservation/users', UserRouter);

app.all('/:path(*)', (req : Request, res : Response, next : NextFunction) => {
  next(new AppError(`Cant find ${req.originalUrl}`, 404));
});

//error middleware
app.use(globalHandler);

export default app;