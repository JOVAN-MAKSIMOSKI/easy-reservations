import express, { Request, Response } from 'express';
import { getAllRestaurants, postRestaurant, getRestaurantByID, makeReservation, deleteRestaurant, postTable, deleteTable, cancelReservation} from '../../controllers/restaurant.controller';
import { protectRoute, restrictTo  } from '../../controllers/auth.controller';

const Router = express.Router()
/*
Router.route('/restaurants').get(protectRoute, getAllRestaurants).post(protectRoute, restrictTo('admin'), postRestaurant)
Router.route('/restaurants/:id').delete(protectRoute, restrictTo('admin'), deleteRestaurant).post(protectRoute, restrictTo('admin'), postTable)
Router.route('/restaurants/:id/:date').get(getRestaurantByID)
Router.route('/restaurants/:restaurantID/:date/reserve/:tableID').put(protectRoute, makeReservation)
Router.route('/restaurants/:restaurantID/deleteTable/:tableID').delete(protectRoute, restrictTo('admin'), deleteTable)
Router.route('/restaurants/reservation/:availabilityID').delete(protectRoute, cancelReservation) // accesed trough resturant => table => reservation => delete reservation

export default Router

*/