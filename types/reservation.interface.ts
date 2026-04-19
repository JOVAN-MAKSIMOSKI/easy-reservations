import mongoose from "mongoose";
import { Request } from "express";



// types.ts
export interface IReservation extends mongoose.Document {
  date: Date;
  restaurant: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  availability: mongoose.Types.ObjectId;
  tableID: string;
  timeSlot: string;
  specialRequest?: string;
  preOrder?: string;
  status: string;
}

export interface IBReservation extends mongoose.Document {
  date: Date;
  barbers: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  availability: mongoose.Types.ObjectId;
  seatID: string;
  timeSlot: string;
  status: string;
}

export interface IUser extends Document {
   _id : string;
    role: string;
    name: string;
    email: string;
    phone: string;
    photo?: string;
    favoriteRestaurants: mongoose.Types.ObjectId[];
    password: string;
    passwordChangedAt : Date
    confirmPassword?: string;
    comparePassword(candidatePassword: string): Promise<boolean>;
    passwordResetToken : string | undefined;
    passwordResetExpires : Date | undefined;
    refreshToken : string;
    refreshTokenIssuedAt : Date
}

export interface AuthenticatedRequest extends Request {
  user?: IUser
}


export interface BarberSeat {
  seatNumber: number;
  isActive: boolean;
}

export interface BarberDoc extends Document {
  name: string;
  slug?: string;
  number: number;
  seats: BarberSeat[];  // 👈 must exist here!
  imageCover: string;
  operatingDays: string[];
  operatingTime: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
