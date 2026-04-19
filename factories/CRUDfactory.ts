// factory/deleteOne.ts
import { NextFunction, Request, Response } from 'express';
import { Model } from 'mongoose';
import { AppError } from '../utils/AppError';
import { BarbersModel } from '../models/barbers/barbers.model';
import { RestaurantModel } from '../models/restaurant/restaurantmodel';

export const deleteOne = (Model : any) => {
  return async (req: Request, res: Response, next : NextFunction) => {
    try {
      const id = req.params.id;
      const doc = await Model.findByIdAndDelete(id);

      if (!doc) {
         res.status(404).json({
          success: false,
          message: `${Model.modelName} not found`
        });
        return
      }

      res.status(200).json({
        status: 'success',
        message: `${Model.modelName} deleted successfully`
      });
    } catch (err) {
      
      console.error(`Error deleting ${Model.modelName}:`, err);
      next(err)
    }
  };
};
