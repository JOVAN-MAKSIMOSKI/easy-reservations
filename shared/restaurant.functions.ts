import mongoose from 'mongoose';
import Restaurant from '../models/restaurant/restaurantmodel';
import Availability from '../models/restaurant/availabilitymodel'; 
import { table } from 'console';
import Barbers from '../models/barbers/barbers.model';
import { AppError } from '../utils/AppError';
import BarbersAvailability from '../models/barbers/barbersavavailability.model';
import { NextFunction } from 'express';





export const findAvailabilityByTableAndTime = async (
  restaurantId: string, //valjda string samo
  tableID: string,
  date: Date,
  timeSlot: string
) => {

console.log(restaurantId, tableID, date, timeSlot)
  const tableNumber = (await Restaurant.findOne(
  { 'tables._id': tableID },
  { 'tables.$': 1 }
))?.tables?.[0]?.tableNumber;

if(!tableNumber) {
  throw new Error(`Table with ID ${tableID} not found in restaurant ${restaurantId}`);
}



const startOfDay = new Date(Date.UTC(
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
  0, 0, 0, 0
));

const endOfDay = new Date(Date.UTC(
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
  23, 59, 59, 999
));



const availability = await Availability.findOne({
  restaurant: restaurantId,
  tableNumber: tableNumber,
  timeSlot: timeSlot,
  date: { $gte: startOfDay, $lte: endOfDay },
   isAvailable: true
});

if(availability?.isAvailable === false){
  throw new AppError("Seat has been already reserved", 409); // 409 Conflict
}

if (!availability) {
  throw new Error("Availability not found for the selected date and timeeee");
}

  


const availabilityId = availability._id;

  
/*
  if (!availability.isAvailable) {
    throw new Error('Table is already reserved for the selected time slot');
  }
    */  
  return availabilityId;
};
/*

export const findRestaurantTable = async (
  restaurantId: mongoose.Types.ObjectId | string,
  tableNumber: number
) => {
  const restaurant = await Restaurant.findById(restaurantId);

  if (!restaurant) throw new Error('Restaurant not found');

  const table = restaurant.tables.find((t: { tableNumber: number; }) => t.tableNumber === tableNumber);
  if (!table) throw new Error(`Table ${tableNumber} not found`);

  return { restaurant, table };
};



*/












//BARBERS

export const findBarbersAvailabilityBySeatAndTime = async (
  barbersID: string, //valjda string samo
  seatID: string,
  date: Date,
  timeSlot: string,
) => {

console.log(barbersID, seatID, date, timeSlot)
  const seat = (await Barbers.findOne(
   { 'seats._id': seatID },
  { 'seats.$': 1 }
))?.seats?.[0]?.seatNumber;

if(!seat) {
  throw new Error(`Seat with ID ${seatID} not found in ${barbersID}`);
}

console.log(seat)

const startOfDay = new Date(Date.UTC(
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
  0, 0, 0, 0
));

const endOfDay = new Date(Date.UTC(
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
  23, 59, 59, 999
));



const availability = await BarbersAvailability.findOne({
  barbers: barbersID,
  seat : seat,
  timeSlot: timeSlot,
  date: { $gte: startOfDay, $lte: endOfDay },
   isAvailable: true
});

if(availability?.isAvailable === false){
  throw new AppError("Seat has been already reserved", 409); // 409 Conflict
}

if (!availability) {
  throw new Error("Availability not found for the selected date and timeee");
}

  


const availabilityId = availability._id;

  
/*
  if (!availability.isAvailable) {
    throw new Error('Table is already reserved for the selected time slot');
  }
    */  
  return availabilityId;
};



