import express from "express"
import { deleteTable, postTable} from '../../controllers/restaurant.controller';

import { protectRoute, restrictTo  } from '../../controllers/auth.controller';


const Router = express.Router({ mergeParams: true });



//  Post table
Router.route('/').post(protectRoute, restrictTo('admin'), postTable)

//  Edit table


//  Delete table
Router.route('/:tableID').delete(protectRoute, restrictTo('admin'), deleteTable)



export default Router