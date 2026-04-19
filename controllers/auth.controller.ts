import { NextFunction, Request, Response } from "express";
import User, { IUserDocument } from "../models/usermodel";
import jwt, { JwtPayload, SignOptions, Secret } from "jsonwebtoken";
import { AppError } from "../utils/AppError";
import { AuthenticatedRequest, IUser } from "../types/reservation.interface"
import { sendEmail } from "../utils/email";
import crypto from "crypto"
import * as argon2 from 'argon2'
import { createRefreshToken, createSignToken, RefreshToken, signToken } from "../utils/authHelper"

import dotenv from 'dotenv';
dotenv.config();





const JWT_SIGNTOKEN_SECRET = process.env.JWT_SIGNTOKEN_SECRET!

if(!JWT_SIGNTOKEN_SECRET){
    throw new Error('there is no jwt sign token secret provided!')
}


/*  
    *****PLAN*****
User registers → backend:
  1. Creates user in DB
  2. Generates access token (15 min)
  3. Generates refresh token (7-90 days)
  4. Sends:
     - Access token in JSON
     - Refresh token in httpOnly cookie

Frontend stores access token in memory (not localStorage)
Frontend automatically refreshes token using /refresh endpoint when it expires
*/







// Helper to assert user type with refreshToken fields
type UserWithRefresh = IUserDocument & { refreshToken?: string; refreshTokenIssuedAt?: Date; sessions?: Array<{ tokenHash: string; createdAt?: Date; lastUsedAt?: Date; ip?: string; userAgent?: string }>; };

export const registerUser = async (req: Request, res: Response, next : NextFunction) => {
    try {
        // Create a new user instance with all required fields
        const newUser = new User({
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            photo: req.body.photo,
            password: req.body.password,
            confirmPassword: req.body.confirmPassword,
        });

            // Generate a refresh token before the initial save
        const refreshToken = RefreshToken(newUser._id);
        // Store only a hash of the refresh token in the DB as a session entry (Argon2)
        const refreshTokenHash = await argon2.hash(refreshToken);
        newUser.sessions = [{ tokenHash: refreshTokenHash, createdAt: new Date(), lastUsedAt: new Date(), ip: req.ip, userAgent: req.get('user-agent') }];
        newUser.refreshTokenIssuedAt = new Date();

        // Save the new user with the refresh token included
        await newUser.save();
  
        // Set cookies and respond
        const accessToken = createSignToken(newUser, res);
        // Pass the already-generated refresh token to the cookie helper
        createRefreshToken(newUser, res, refreshToken);

        // Remove sensitive fields from response
        const userObj = newUser.toObject() as any;
        delete userObj.refreshToken;
        delete userObj.refreshTokenIssuedAt;
        delete userObj.password;
        res.status(201).json({
            status: 'success',
            token: accessToken,
            data: { user: userObj }
        });
    } catch (err) {
        next(err);
    }
};


export const loginUser = async (req: Request, res: Response, next: NextFunction) : Promise<void> => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return next(new AppError('Email and password are required', 400));
        }
    const user = await User.findOne({ email }).select('+password +sessions');
        if (!user) {
            return next(new AppError('Incorrect email or password', 401));
        }

        const correctPass = await user.correctPassword(password, user.password);
        if (!correctPass) {
            return next(new AppError('Incorrect email or password', 401));
        }

    // Generate and store new refresh token (rotation)
    const refreshToken = RefreshToken(user._id);
    // Store hash in DB only as a new session entry (Argon2)
    const refreshTokenHash = await argon2.hash(refreshToken);
    const sessionEntry = { tokenHash: refreshTokenHash, createdAt: new Date(), lastUsedAt: new Date(), ip: req.ip, userAgent: req.get('user-agent') };
    // ensure sessions array exists
    (user as any).sessions = (user as any).sessions || [];
    (user as any).sessions.push(sessionEntry);
    user.refreshTokenIssuedAt = new Date();
    await user.save();

        // Set cookies and respond
        const accessToken = createSignToken(user, res);
        createRefreshToken(user, res, refreshToken);

        // Remove sensitive fields from response
        const userObj = user.toObject() as any;
        delete userObj.refreshToken;
        delete userObj.refreshTokenIssuedAt;
        delete userObj.password;
        res.status(200).json({
            status: 'success',
            token: accessToken,
            data: { user: userObj }
        });
    } catch (err) {
        next(err);
    }
}



// Refresh token endpoint (rotation)
export const refreshTokenHandler = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies?.refresh_token || req.body.refresh_token;
        if (!token) return next(new AppError('No refresh token provided', 401));
        
        let decoded: any;
        try {
            decoded = jwt.verify(token, process.env.JWT_REFRESHTOKEN_SECRET!);
        } catch (err) {
            return next(new AppError('Invalid or expired refresh token', 401));
        }

        // Ensure token is a refresh token
        if (!decoded || (decoded as any).type !== 'refresh') {
            res.clearCookie('refresh_token');
            res.clearCookie('sign_token');
            return next(new AppError('Invalid token type', 401));
        }
        
    // Explicitly select the sessions tokenHash field
    const user = await User.findById(decoded.id).select('+sessions') as UserWithRefresh;
        if (!user) {
            // No such user — possible tampering or deleted account
            // Clear any cookies just in case and reject
            res.clearCookie('refresh_token');
            res.clearCookie('sign_token');
            return next(new AppError('Refresh token is invalid', 401));
        }

    // If the provided token does not match what we have in DB, treat as refresh-token reuse
    // find session matching this token by verifying Argon2 hashes
    const sessions = (user as any).sessions || [];
    let sessionIndex = -1;
    let legacyMatch = false;
    const presentedSha = crypto.createHash('sha256').update(token).digest('hex');
    for (let i = 0; i < sessions.length; i++) {
        const s = sessions[i];
        try {
            const ok = await argon2.verify(s.tokenHash, token);
            if (ok) { sessionIndex = i; break; }
        } catch (e) {
            // verification error - fall back to legacy sha256 compare
        }
        // Fallback: support legacy sha256-hashed sessions created before migration
        if (s.tokenHash === presentedSha) {
            sessionIndex = i;
            legacyMatch = true;
            break;
        }
    }

    if (sessionIndex === -1) {
            // Reuse detected or session not found: revoke all sessions for this user (best-effort)
            try {
                await User.findByIdAndUpdate(user._id, { $unset: { sessions: "", refreshToken: "", refreshTokenIssuedAt: "" } });
            } catch (e) {
                console.error('[refreshTokenHandler] failed to revoke sessions for user', user._id, e);
            }

            res.clearCookie('refresh_token');
            res.clearCookie('sign_token');
            console.warn('[refreshTokenHandler] Refresh token reuse detected for user', user._id, {
                ip: req.ip,
                ua: req.get('user-agent')
            });
            return next(new AppError('Refresh token reuse detected. All sessions have been revoked. Please log in again.', 401));
    }

    // Rotate refresh token for this session only
    const newRefreshToken = RefreshToken(user._id);
    const newRefreshTokenHash = await argon2.hash(newRefreshToken);
    // If the match was legacy sha256, we don't need to upgrade the presented token's hash
    // because we're rotating the session now. Update session entry with new Argon2 hash.
    (user as any).sessions[sessionIndex].tokenHash = newRefreshTokenHash;
    (user as any).sessions[sessionIndex].lastUsedAt = new Date();
    user.refreshTokenIssuedAt = new Date();
    await user.save();

        // Issue new access token
        const newAccessToken = signToken(user._id)

        // Set new refresh token cookie using helper
        createRefreshToken(user, res, newRefreshToken);
        
        res.status(200).json({
            status: 'success',
            token: newAccessToken
        });
    } catch (err) {
        return next(new AppError('Could not refresh token', 401));
    }
};

// Logout endpoint
export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies?.refresh_token || req.body.refresh_token;
        if (token) {
            // Remove only the session matching this refresh token
            const decoded: any = jwt.decode(token);
            if (decoded && decoded.id) {
                const userToUpdate = await User.findById(decoded.id).select('+sessions') as UserWithRefresh;
                if (userToUpdate) {
                    const sessions = (userToUpdate as any).sessions || [];
                    let removeIndex = -1;
                    const presentedSha = crypto.createHash('sha256').update(token).digest('hex');
                    for (let i = 0; i < sessions.length; i++) {
                        try {
                            const ok = await argon2.verify(sessions[i].tokenHash, token);
                            if (ok) { removeIndex = i; break; }
                        } catch (e) {
                            // ignore
                        }
                        // Fallback to legacy sha256 stored hashes
                        if (sessions[i].tokenHash === presentedSha) { removeIndex = i; break; }
                    }
                    if (removeIndex !== -1) {
                        (userToUpdate as any).sessions.splice(removeIndex, 1);
                        await userToUpdate.save();
                    }
                }
            }
        }
        res.clearCookie('sign_token');
        res.clearCookie('refresh_token');
        res.status(200).json({ status: 'success', message: 'Logged out' });
    } catch (err) {
        return next(new AppError('Could not log out', 400));
    }
};




export const protectRoute = async (req : AuthenticatedRequest, res : Response, next : NextFunction) => {
      try {
            let token: string | undefined;

            // 1) Get token from Authorization header if present
            if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')){
                 token = req.headers.authorization.split(' ')[1];
            }

            // 1b) Fallback: accept access token from httpOnly cookie named 'sign_token'
            if(!token) {
                token = (req as any).cookies?.sign_token; // cookie-parser populates req.cookies
            }

            // 1c) If still no token, reject
            if(!token) {
                return next(new AppError('You are not authorised', 401))
            }

            // 2) Verfication token (if sb. manipulated the data or the token has expired) payload = userID
            const verifyToken = (token: string, secret: string): Promise<JwtPayload> => {
              return new Promise((resolve, reject) => {
              jwt.verify(token, secret, (err, decoded) => {
               if (err) return reject(err);
              resolve(decoded as JwtPayload);
          });
      });
  };
            const decoded = await verifyToken(token, JWT_SIGNTOKEN_SECRET);

            // Ensure this is an access/sign token
            if (!decoded || (decoded as any).type !== 'sign') {
                return next(new AppError('Invalid token type', 401));
            }
            

            //3) Make sure the user still exists
            const CurrentUser = await User.findById(decoded.id);
            if(!CurrentUser){
                return next(new AppError('The user that belongs to the token does no longer exist', 401))
            }



            //4) Check if user has changed password after the token was issued
            if(!decoded.iat){
                return next(new AppError('There is an issue with the JWT : issued at is missing', 400))
            }
            if(CurrentUser.changedPassword(decoded.iat)){
                return next(new AppError('User has recently changed its password, please log in again', 401))
            }
            


            req.user = CurrentUser 
            next();


/*
            res.status(200).json({
            status : 'success',
            token
        })
            */


        }
       catch(err) {
            console.log('Error in protectRoute:', err);
            next(err);
        }
    }

    export const restrictTo = (...roles : string[]) => {
        return (req : AuthenticatedRequest, res : Response, next : NextFunction) => {
            const role = req.user?.role;
            if(!role){
                return next(new AppError('User role is not defined', 400))
            }
            if(!roles.includes(role)) {
                return next(new AppError('You do not have premission to perform this action', 403))
            }
             next();
        }
    }


    export const forgotPass = async (req : Request, res : Response, next : NextFunction) => {
        try{
            //1) Get user based on posted email
            const newUser = await User.findOne({email : req.body.email});
            if(!newUser){
                return next(new AppError('There is no user with this email adress', 404));
            }

            //2) generate the random reset token
            const resetToken = newUser.createPasswordResetToken();
            await newUser.save({ validateBeforeSave : false })

            //3) send it to users email
             const resetURL = `${req.protocol}://${req.get('host')}/api/v1/easy-reservation/resetPassword/${resetToken}`;
             const html = `<p>Click <a href="${resetURL}">here</a> to reset your password.</p>`;

             
                 await sendEmail({
                   to: newUser.email,
                   subject: 'Your password reset token, it is valid for 30 minutes',
                   html
            });


              res.status(200).json({
                status : 'success - email sent',
        })
        }
        catch(err) {
            console.log('Error in forgotPass:', err);
            next(err);
        }
    }



    
    export const resetPass = async (req : Request, res : Response, next : NextFunction) => {
        try{
            //1) fetch the user based on the token
            const token = req.params.token;
            if(!token){
                next(new AppError('token is missing from the parametars', 400))
            }
            
            const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

            const user = await User.findOne({passwordResetToken : hashedToken, passwordResetExpires : {$gt : Date.now()}
        })

            //2) If the token hasn't expired and there is still a user, set the new password
            if(!user){
                return next(new AppError('Token is invalid or expired', 400))
            }
            user.password = req.body.password
            user.confirmPassword = req.body.confirmPassword
            
            user.passwordResetToken = undefined
            user.passwordResetExpires = undefined
            
            await user.save()

            //3) Update changedPasswordAt

              

        res.status(200).json({
            status : 'success',
            message : 'please log in again with the new credentials'
        })
        }
      catch(err){
          console.log('Error in resetPass:', err);
          next(err);
      }
    }
