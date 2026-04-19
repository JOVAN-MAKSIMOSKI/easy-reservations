import { NextFunction, Request, Response } from "express";
import User from "../models/usermodel";
import { AppError } from "../utils/AppError";

// Extend Express Request interface to include 'user'
declare global {
    namespace Express {
        interface Request {
            user?: any;
        }
    }
}



export const getAllUsers = async (req : Request , res : Response, next: NextFunction) => {
    try{
        const Users = await User.find();

        res.status(200).json({
            status : 'success',
            Users
        })

    }
    catch(err){
        next(err);
    }
}

export const getUser = async(req : Request, res : Response, next : NextFunction) => {
    try{
        const id = req.params.id;
        if(!id){
            return next(new AppError('the id is missing', 400));
        }
        const user = await User.findById(id);

        res.status(200).json({
            status : 'success',
            user
        })
    }
    catch(err) {
        next(err);
    }
}

export const getMe = async(req : Request, res : Response, next : NextFunction) => {
    try{
        req.params.id = req.user.id;
        next()
    }
    catch(err) {
        next(err);
    }
}