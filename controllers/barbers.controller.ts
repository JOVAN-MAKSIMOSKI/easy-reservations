import { NextFunction, Request, Response } from "express";
import { deleteOne } from "../factories/CRUDfactory"
import { APIFeatures } from "../utils/APIFeatures";
import mongoose, { PopulatedDoc, Types } from "mongoose";
import { table } from "console";
import { AppError } from "../utils/AppError";
import Barbers from "../models/barbers/barbers.model";
import BarbersReservation from "../models/barbers/barbersReservation.model";
import BarbersAvailability from "../models/barbers/barbersavavailability.model";

export const getAllBarbers = async (req : Request , res : Response, next : NextFunction) => {
        
    try{    
	
  const features = new APIFeatures(Barbers.find().select('name imageCover operatingDays operatingTime isActive'), req.query).filter().sorting().limiting().pagination();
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
                next(err)
        }
}




export const getBarberByID = async (req : Request, res : Response, next : NextFunction) => {
    try{
        const barberID = req.params.id;
        const date = req.params.date;

        if(!barberID || !date){
            return next(new AppError('id or date from parametars arent fetched properly', 400))
        }

        // Call the static method to ensure and fetch restaurant with availabilities for the date
        const barber = await Barbers.getBarbersWithAvailabilitiesForDate(barberID, new Date(date));
        if (!barber) {
           return next(new AppError('barber not found for that ID', 400))
        }


        res.status(200).json({
            success: true,
            barber
        });
    }
    catch(err){
        next(err)
        console.log('There has been an error', err);
    }
}




export const postBarberShop = async(req : Request, res : Response, next : NextFunction) => {
    try{
        const newBarber = await Barbers.create({
            name : req.body.name,
            number : req.body.number,
          //  adress : req.body.adress,
            imageCover : req.body.imageCover,
            operatingDays : req.body.operatingDays,
            operatingTime : req.body.operatingTime,
            isActive : req.body.isActive !== undefined ? req.body.isActive : true,
            seats : req.body.seats || [] // Initialize with empty array if not provided
        });
         res.status(201).json({
            status: 'success',
            data: {
                newBarber
            }
        });
        
    }
     catch(err){
             next(err)
        }
    
}
export const postSeat = async (req: Request, res: Response, next : NextFunction) => {
    try {
        const barbersID = req.params.barbersID;
        const barber = await Barbers.findById(barbersID);
        if (!barber) {
         return next(new AppError('barber not found for that ID', 400))
        
        }
        
        barber.seats.push({
            seatNumber: req.body.seatNumber,
            isActive: req.body.isActive !== undefined ? req.body.isActive : true
        });
        await barber.save();
        res.status(200).json({
            status: 'success',
            data: barber.seats
        });
    } catch (err) {
        next(err)
        console.log('There has been an error', err);
    }
};
export const deleteBarber = deleteOne(Barbers)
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
             res.status(404).json({ 
            status : 'failed',
            message : err
            })
            console.log('There has been an error', err);
        }
}
*/
export const deleteSeat = async(req : Request, res : Response, next : NextFunction) => {
    try{
        const barbersID = req.params.barbersID
        const seatID = req.params.seatID

        if(!barbersID || !seatID){
            return next(new AppError('parametars are not found for the delete function', 400))
        }


        const barber = await Barbers.findById(barbersID);
        if (!barber) {
            return next(new AppError('BarberShop not found not found', 400));
        }

        const seat = barber.seats.id(seatID); // MongoDB's built-in subdocument method
        if (!table) {
       throw new Error('Table not found');
        }

        res.status(200).json({
            status : 'success',
            table
        })


    }
     catch(err){
            next(err)
            console.log('There has been an error', err);
        }
}



export const makeReservation = async(req : Request, res : Response, next : NextFunction) => {
    try{

       const barbersIdRaw = req.params.barbersID; 
       const barbersId = new mongoose.Types.ObjectId(barbersIdRaw); 
       

     
        const ResDate: Date = new Date(req.params.date);
        const seatid = req.params.seatID;

        if(!barbersId || !ResDate || !seatid){
            return next(new AppError('Parametars not fetched properly', 400))
        }

        const reservation = await BarbersReservation.reserveBarber(barbersId, seatid, ResDate, req.body.timeSlot,  /* req.body.userID, */);

         if (!reservation) {
             return next(new AppError('Barber is already reservred for that time', 400))
        }

          res.status(201).json({
          status: 'success',
          data:  reservation
     });
        
        

    }
    catch(err){ 
          next(err)
          console.log('There has been an error', err);
        }
    
}
  

 export const cancelReservation = async(req : Request, res : Response, next : NextFunction) => {
    try{
        const availabilityID = req.params.availabilityID
        if(!availabilityID){
           return next(new AppError('Availability not found', 400))
        }

        const availability = await BarbersAvailability.findByIdAndDelete(availabilityID);

        res.status(200).json({  
            status : 'success',
            message : 'reservation has been cancelled'
        })

    }
    catch(err){
            next(err)
            console.log('There has been an error', err);
        }

 }







 //DEBUGGING FUNCTIONS!!!!

 export const getAllAvailabilities = async(req : Request, res : Response, next : NextFunction) => {
    try{

            const availabilities = await BarbersAvailability.find();


            res.status(200).json({
                status : 'success',
                availabilities
            })
    }
        catch(err){
                next(err)
            console.log('There has been an error', err);
        }
 }

 export const postAvailability = async(req : Request, res : Response, next : NextFunction) => {
    try{

        const availability = await BarbersAvailability.create({
             barber : req.body.barber,
             seat : req.body.seat,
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
            next(err)
            console.log('There has been an error', err);
        }
 }
