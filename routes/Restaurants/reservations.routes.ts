import express from "express"
import { makeReservation, cancelReservation} from '../../controllers/restaurant.controller';

import { protectRoute, restrictTo  } from '../../controllers/auth.controller';


const Router = express.Router({ mergeParams: true });




// To create (make) a reservation:
   Router.route('/')          
   .put(protectRoute, makeReservation); 

// To cancel (delete) a reservation:
Router.route('/:availabilityID')        // accesed trough resturant => table => reservation => delete reservation
  .delete(protectRoute, cancelReservation);



export default Router