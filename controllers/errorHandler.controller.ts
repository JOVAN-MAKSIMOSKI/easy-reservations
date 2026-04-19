import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

import dotenv from 'dotenv';
dotenv.config();

const handleDuplicateDBFields = (err: any): AppError => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  const message = `Duplicate field value: ${value}. Please use another ${field}`;
  return new AppError(message, 400);
};


const handleCastErrorDB = (err: any): AppError => { 
    const message = `Invalid ${err.path}: ${err.value}` 
    return new AppError(message, 400);
 }

const handleValidationError = (err: any): AppError => {
  // Guard against undefined errors object

  const messages = Object.values(err.errors).map((val: any) => val.message);
  return new AppError(messages.join(", "), 400);
};

const handleJWTExpiredError = (err: any): AppError => new AppError('Your log in session has expired, please log in again!', 401)



const sendErrorDev = (err: AppError, res: Response) => {
    res.status(err.statusCode).json({
        status: err.status,
        message: err.message || 'error message',
        stack: err.stack,
        error: err
    });
}

const sendErrorProd = (err: AppError, res: Response) => {
    // Trusted operational error, sends 
    if (err.isOperational) {
        res.status(err.statusCode).json({
            status: err.status,
            message: err.message || 'error message'
        });
    }
    // Don't leak error details, maybe a programming error 
    else {
        console.error('ERROR', err);
        res.status(500).json({
            status: 'error',
            message: 'something went very wronggg'
        });
    }
}

export const globalHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
    
    
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';
    
    const env = process.env.NODE_ENV;
    

    if (!env) {
        res.status(500).json({
            status: 'error',
            message: 'Environment configuration error'
        });
        return;
    }

    if (env === 'development') {
        sendErrorDev(err, res);
    }
    else if (env === 'production') {
        let error = err;
        
        // Transform specific MongoDB errors into operational AppErrors
        if (error.name === 'CastError')    error = handleCastErrorDB(error);
        if (error.code === 11000) error = handleDuplicateDBFields(error)
        if (error.name === 'ValidationError') error = handleValidationError(error)
        if (error.name === 'TokenExpiredError') error = handleJWTExpiredError(error) 
        
        // Add more error transformations here as needed
        // else if (error.name === 'ValidationError') {
        //     error = handleValidationErrorDB(error);
        // }
        
        sendErrorProd(error, res);
    }
    else {
        res.status(500).json({
            status: 'error',
            message: 'Unknown environment configuration'
        });
    }
   
    console.log('error middleware activated');
}






