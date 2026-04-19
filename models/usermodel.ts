import mongoose, { HydratedDocument } from "mongoose";
import crypto from "crypto"
import validator from "validator";
import { IUser } from "../types/reservation.interface";
 import * as argon2 from "argon2"





  export interface IUserDocument extends HydratedDocument<IUser> {    
     correctPassword(candidatePassword: string, userPassword: string): Promise<boolean>;
     changedPassword(JWTTimestamp : number) : boolean;
      createPasswordResetToken() : string
      sessions?: Array<{
          tokenHash: string;
          createdAt?: Date;
          lastUsedAt?: Date;
          ip?: string;
          userAgent?: string;
      }>
  }



const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'USER ERROR: Name is required'],
        maxLength: [50, 'USER ERROR: Name must not be longer than 50 chars']
    },
    email: {
        type: String,
        required: [true, 'USER ERROR: Email is required'],
        unique: true,
        lowercase: true, 
        validate : [validator.isEmail, 'USER ERROR: Invalid email format']
    },
    phone: {
        type: String,
        required: [true, 'USER ERROR: Phone number is required']
    },
    role : {
        type: String,
        enum: ['user', 'admin'],
        default : 'user' //there won't exist a dropdown for this field in the frontend, so no need to validate it, admins can manage reservations and restaurant
    },
    photo: String,
    password: {
        type: String,
        required: [true, 'USER ERROR: Password is required'],
        minlength: [6, 'USER ERROR: Password must be at least 6 characters long'],
        select : false
    },
    confirmPassword : {
        type: String, 
        required: [true, 'USER ERROR: Password confirmation is required'],
        select : false, // Do not return this field in queries
        validate: {
            validator: function(value : string) {
                return value === (this as any).password;   //change the any later by adding an interface for User
            },
            message: 'USER ERROR: Password confirmation does not match password'
        }
    },
    refreshToken : {
        type : String,
        select : false
    },
    // Per-session refresh tokens: store hashed tokens with metadata
    sessions: [{
        tokenHash: {
            type: String,
            select: false
        },
        createdAt: Date,
        lastUsedAt: Date,
        ip: String,
        userAgent: String
    }],
    refreshTokenIssuedAt : Date,
    passwordChangedAt : Date,
    passwordResetToken : String,
    passwordResetExpires : Date,
    favoriteRestaurants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant'
    }]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

UserSchema.virtual('reservations', {
    ref: 'Reservation',
    localField: '_id',
    foreignField: 'user'
});



UserSchema.pre('save', async function(next) {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) return next();

    try {
        // Hash password with Argon2
        const hashedPassword = await argon2.hash(this.password, {
            type: argon2.argon2id,
            memoryCost: 2 ** 16, // 64 MB
            timeCost: 3, // 3 iterations
            parallelism: 1, // 1 thread
        });

        this.password = hashedPassword;
        // Remove confirmPassword after validation, before saving
        this.confirmPassword = undefined as any;
        next();
    } catch (error) {
        next(error as Error);
    }
});

UserSchema.pre('save', function(next) {
    if(!this.isModified('password') || this.isNew) return next();

      this.passwordChangedAt = new Date(Date.now() - 1000); //1 sec later 
      next();
})

/*
UserSchema.pre<HydratedDocument<IUser>>('save', async function (next) {
    this.confirmPassword = undefined as any;
    if (!this.isModified('password')) return next();

  this.password = await argon2.hash(this.password, {
    type: argon2.argon2id,
    memoryCost: 2 ** 16, // 64MB
    timeCost: 3,
    parallelism: 1
  });

  this.confirmPassword = undefined as any;
  next();
});

*/

// Compare candidate password to stored hash
UserSchema.methods.correctPassword = async function (
  candidatePassword: string,
  userPassword: string
): Promise<boolean> {
  return await argon2.verify(userPassword, candidatePassword);
};


UserSchema.methods.changedPassword = function(JWTTimestamp: number) {
    if(this.passwordChangedAt){
        const changedTimeStamp = Math.floor(this.passwordChangedAt.getTime()  / 1000)  //converts milliseconds to seconds and making sure it is an integer
        return JWTTimestamp < changedTimeStamp   //100 < 200 token was issued at time 100 but the password was changed at time 200 => after the token was issued so we return true(password has been changed after)
    }
    return false
}


UserSchema.methods.createPasswordResetToken = function() {
    const resetToken = crypto.randomBytes(32).toString('hex');

    this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    this.passwordResetExpires = Date.now() + 30 * 60 * 1000;
    console.log('password reset token', resetToken)
    return resetToken
}



const User = mongoose.model<IUserDocument>('User', UserSchema);
export default User;