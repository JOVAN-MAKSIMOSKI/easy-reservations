import express, { Request, Response } from 'express'
import { registerUser, loginUser, forgotPass, resetPass, logout, refreshTokenHandler, protectRoute } from '../../controllers/auth.controller'

import {getAllUsers, getMe, getUser } from '../../controllers/user.controller'

const Userouter = express.Router()

Userouter.route('/sign-up').post(registerUser);
Userouter.route('/login').post(loginUser);
Userouter.route('/logout').post(logout);

// Helper to catch async errors
const asyncHandler = (fn: any) => (req: Request, res: Response, next: any) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

Userouter.route('/me').get(
  protectRoute,
  asyncHandler(getMe),
  asyncHandler(getUser)
)

Userouter.route('/forgotPassword').post(forgotPass);
Userouter.route('/resetPassword/:token').patch(resetPass);


Userouter.route('/refresh-token').post(refreshTokenHandler)

Userouter.route('/getAllUsers').get(getAllUsers)

// Debug endpoint to view cookies
Userouter.get('/debug-cookies', (req, res) => {
  res.json(req.cookies);
});



export default Userouter