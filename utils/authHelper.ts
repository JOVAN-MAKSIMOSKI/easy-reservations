import {NextFunction, Request, Response, CookieOptions } from "express";
import { IUserDocument } from "../models/usermodel";
import jwt, { SignOptions } from "jsonwebtoken";
import { IUser } from "../types/reservation.interface"

const JWT_SIGNTOKEN_SECRET = process.env.JWT_SIGNTOKEN_SECRET!;
const JWT_SIGNTOKEN_EXPIRESIN: SignOptions['expiresIn'] = (process.env.JWT_SIGNTOKEN_EXPIRESIN || '15m') as SignOptions['expiresIn'];

const JWT_REFRESHTOKEN_SECRET = process.env.JWT_REFRESHTOKEN_SECRET!;
const JWT_REFRESHTOKEN_EXPIRESIN : SignOptions['expiresIn'] = (process.env.JWT_REFRESHTOKEN_EXPIRESIN || '90d') as SignOptions['expiresIn']

// Cookie defaults. These env vars are optional; sensible defaults are applied.
// JWT_SIGNCOOKIE_EXPIRESIN = minutes (default 15)
// JWT_REFRESH_COOKIE_EXPIRESIN = days (default 90)
const DEFAULT_SIGN_COOKIE_MINUTES = Number(process.env.JWT_SIGNCOOKIE_EXPIRESIN) || 15;
const DEFAULT_REFRESH_COOKIE_DAYS = Number(process.env.JWT_REFRESH_COOKIE_EXPIRESIN) || 90;

export const RefreshToken = (id: any) => {
    return jwt.sign({id, type : 'refresh'}, JWT_REFRESHTOKEN_SECRET as string, {
        expiresIn: JWT_REFRESHTOKEN_EXPIRESIN
    })
}  

export const signToken = (id: any) => {
    return  jwt.sign({id, type : 'sign'}, JWT_SIGNTOKEN_SECRET as string, {
            expiresIn: JWT_SIGNTOKEN_EXPIRESIN
        })
}
        


const getCookieOptions = (type: 'sign' | 'refresh'): CookieOptions => {
    const isProd = process.env.NODE_ENV === 'production';
    const base: CookieOptions = {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
    };

    if (type === 'sign') {
        return {
            ...base,
            expires: new Date(Date.now() + DEFAULT_SIGN_COOKIE_MINUTES * 60 * 1000)
        };
    }

    return {
        ...base,
        expires: new Date(Date.now() + DEFAULT_REFRESH_COOKIE_DAYS * 24 * 60 * 60 * 1000)
    };
};

export const createRefreshToken = (user: IUser, res: Response, token: string): string => {
    const cookieOptions = getCookieOptions('refresh');
    res.cookie('refresh_token', token, cookieOptions);
    return token;
};

export const createSignToken = (user: IUser, res: Response): string => {
    const token = signToken(user._id);
    const cookieOptions = getCookieOptions('sign');
    res.cookie('sign_token', token, cookieOptions);
    return token;
};

