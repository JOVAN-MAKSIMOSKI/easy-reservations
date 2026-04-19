import express, { Request, Response } from 'express';
import { getAllBarbers, getAllAvailabilities, postAvailability, postBarberShop, deleteBarber, getBarberByID} from '../../controllers/barbers.controller';

import seatsRouter from "./seats.routes"
import BarberReservationsRouter from "./BarberReservations.routes"

import { protectRoute, restrictTo  } from '../../controllers/auth.controller';

const BarbersRouter = express.Router()


//  Get all restaurants
BarbersRouter.route('/').get(protectRoute, getAllBarbers).post(protectRoute, restrictTo('admin'), postBarberShop)
//  Delete restaurant
BarbersRouter.route('/:id').delete(protectRoute, restrictTo('admin'), deleteBarber) 
//  Get restaurant by ID
BarbersRouter.route('/:id/:date').get(protectRoute, getBarberByID)

BarbersRouter.route('/availabilities').get(getAllAvailabilities).post(postAvailability)


BarbersRouter.use('/:barbersID/seat', seatsRouter);
BarbersRouter.use('/:barbersID/:date/:seatID', BarberReservationsRouter);




export default BarbersRouter