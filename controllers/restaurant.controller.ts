import { NextFunction, Request, Response } from "express";
import Restaurant from "../models/restaurant/restaurantmodel";
import Availability from "../models/restaurant/availabilitymodel";
import Reservation from "../models/restaurant/reservationmodel";
import { deleteOne } from "../factories/CRUDfactory"


import { APIFeatures } from "../utils/APIFeatures";
import mongoose, { PopulatedDoc, Types } from "mongoose";
import { table } from "console";
import { AppError } from "../utils/AppError";







const getDateKey = (date : Date) => {
  return new Date(date).toISOString().split('T')[0]; // Returns "2024-11-24"
};


export const getAllRestaurants = async (req : Request , res : Response, next : NextFunction) => {
        
    try{    
	
  const features = new APIFeatures(Restaurant.find().select('name imageCover operatingDays operatingTime isActive'), req.query).filter().sorting().limiting().pagination();
        const Restaurants = await features.query


            res.status(200).json({
                status : 'success',
                results : Restaurants.length,
                data : {
                 Restaurants
                }
            })
                }
            catch(err){
                        console.log('There has been an error', err);
                        next(err);
                }
}




export const getRestaurantByID = async (req : Request, res : Response, next : NextFunction) => {
    try{
        const id = req.params.id;
        const date = req.params.date;

        console.log(id, date)

        // Call the static method to ensure and fetch restaurant with availabilities for the date
        const restaurant = await Restaurant.getRestaurantWithAvailabilitiesForDate(id, new Date(date));
        if (!restaurant) {
            res.status(404).json({
                success: false,
                message: 'Restaurant not found'
            });
            return;
        }


        res.status(200).json({
            success: true,
            data: restaurant
        });
    }
    catch(err){
        console.log('There has been an error', err);
        next(err);
    }
}




export const postRestaurant = async(req : Request, res : Response, next : NextFunction) => {
    try{
        console.log('postreq activated')
        const newRestaurant = await Restaurant.create({
            name : req.body.name,
          //  adress : req.body.adress,
            menu : req.body.menu,
            imageCover : req.body.imageCover,
            operatingDays : req.body.operatingDays,
            operatingTime : req.body.operatingTime,
            isActive : req.body.isActive !== undefined ? req.body.isActive : true,
            tables : req.body.tables || [] // Initialize with empty array if not provided
        });
         res.status(201).json({
            status: 'success',
            data: {
                restaurant: newRestaurant
            }
        });
        
    }
     catch(err){
             next(err)
        }
    
}
export const postTable = async (req: Request, res: Response, next : NextFunction) => {
    try {
        const restaurantID = req.params.restaurantID;
        const restaurant = await Restaurant.findById(restaurantID);
        console.log(restaurantID)
        if (!restaurant) {
            res.status(404).json({
                success: false,
                message: 'Restaurant not found'
            });
            return;
        }
        // Add new table to the tables array
        restaurant.tables.push({
            tableNumber: req.body.tableNumber,
            chairCount: req.body.chairCount,
            isActive: req.body.isActive !== undefined ? req.body.isActive : true
        });
        await restaurant.save();
        res.status(200).json({
            status: 'success',
            data: restaurant.tables
        });
    } catch (err) {
        console.log('There has been an error', err);
        next(err);
    }
};
export const deleteRestaurant = deleteOne(Restaurant)
/*export const deleteRestaurant = async(req : Request, res : Response) => {
    try{
        const id = req.params.id;
        const deleteRestaurant = await Restaurant.findByIdAndDelete(id);

        if (!deleteRestaurant) {
            res.status(404).json({
                success: false,
                message: 'Restaurant not found'
            });
            return;
        }
        
        res.status(200).json({
            status: 'success',
            message: 'Restaurant deleted successfully'
        });
    }
     catch(err){
            console.log('There has been an error', err);
            next(err);
        }
}
*/
export const deleteTable = async(req : Request, res : Response, next : NextFunction) => {
    try{
        const restaurantID = req.params.restaurantID
        const tableID = req.params.tableID

        if(!restaurantID  || !tableID){
            return next(new AppError('parametars are not found for the delete function', 400))
        }


        const restaurant = await Restaurant.findById(restaurantID);
        if (!restaurant) {
            return next(new AppError('Restaurant not found', 400));
        }

    const table = restaurant.tables.id(tableID); // MongoDB's built-in subdocument method
        if (!table) {
       throw new Error('Table not found');
        }

        res.status(200).json({
            status : 'success',
            table
        })


    }
     catch(err){
             res.status(404).json({ 
            status : 'failed',
            message : err
            })
            console.log('There has been an error', err);
        }
}



export const makeReservation = async(req : Request, res : Response, next : NextFunction) => {
    try{

       const restaurantIdRaw = req.params.restaurantID; // string from route
       const restaurantId = new mongoose.Types.ObjectId(restaurantIdRaw); // used in queries
       

     
        const ResDate: Date = new Date(req.params.date);
        const tableid = req.params.tableID;

        console.log(restaurantId, ResDate, tableid)
        const reservation = await Reservation.reserveTable(restaurantId, tableid, ResDate, req.body.timeSlot, req.body.specialRequest, req.body.preOrder,  /* req.body.userID, */);

         if (!reservation) {
             res.status(400).json({ error: 'Table is already reserved' });
              return;
        }

          res.status(201).json({
          status: 'success',
         data:  reservation
     });
        
        
    
     }
    catch(err){
         console.log('There has been an error', err);
         next(err)
    }
    
}
  

 export const cancelReservation = async(req : Request, res : Response, next : NextFunction) => {
    try{
        const availabilityID = req.params.availabilityID
        if(!availabilityID){
            next(new AppError('Availability not found', 400))
        }

        const availability = await Availability.findByIdAndDelete(availabilityID);

        res.status(200).json({
            status : 'success',
            message : 'reservation has been cancelled'
        })

    }
    catch(err){
                 res.status(400).json({ 
                status : 'failed',
                message : 'Table may not be available for the selected date and time'
            })
            console.log('There has been an error', err);
        }

 }


 export const getAllAvailabilities = async(req : Request, res : Response, next : NextFunction) => {
    try{

            const availabilities = await Availability.find();


            res.status(200).json({
                status : 'success',
                availabilities
            })
    }
        catch(err){
            console.log('There has been an error', err);
            next(err);
        }
 }

 export const postAvailability = async(req : Request, res : Response, next : NextFunction) => {
    try{

        const availability = await Availability.create({
             restaurant : req.body.restaurant,
             tableNumber : req.body.tableNumber,
             chairCount : req.body.chairCount,
             date : req.body.date,
             timeSlot : req.body.timeSlot,
             createdAt : new Date()

        });

        res.status(200).json({
            status : 'success',
            availability
        })
    }
    catch(err){
            console.log('There has been an error', err);
            next(err);
        }
 }
