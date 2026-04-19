import express, { Request, Response } from 'express';
import { getAllRestaurants, postRestaurant, getRestaurantByID, makeReservation, deleteRestaurant, getAllAvailabilities, postAvailability} from '../../controllers/restaurant.controller';

import tablesRouter from "./tables.routes"
import reservationsRouter from "./reservations.routes"

import { protectRoute, restrictTo  } from '../../controllers/auth.controller';

const RestaurantRouter = express.Router()


//  Get all restaurants
RestaurantRouter.route('/').get(protectRoute, getAllRestaurants).post(protectRoute, restrictTo('admin'), postRestaurant)
//  Delete restaurant
RestaurantRouter.route('/:id').delete(protectRoute, restrictTo('admin'), deleteRestaurant) 
//  Get restaurant by ID
RestaurantRouter.route('/:id/:date').get(getRestaurantByID)

RestaurantRouter.route('/availabilities').get(getAllAvailabilities).post(postAvailability)


RestaurantRouter.use('/:restaurantID/table', tablesRouter);
RestaurantRouter.use('/:restaurantID/:date/:tableID', reservationsRouter);




export default RestaurantRouter