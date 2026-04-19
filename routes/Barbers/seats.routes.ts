import express from "express"
import { deleteSeat, postSeat} from '../../controllers/barbers.controller';

import { protectRoute, restrictTo  } from '../../controllers/auth.controller';


const Router = express.Router({ mergeParams: true });



//  Post seat
Router.route('/').post(protectRoute, restrictTo('admin'), postSeat)

//  Edit seat

//  Delete seat
Router.route('/:seatID').delete(protectRoute, restrictTo('admin'), deleteSeat)



export default Router