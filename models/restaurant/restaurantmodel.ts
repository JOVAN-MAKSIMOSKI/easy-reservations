import mongoose, { Model } from "mongoose";
import Availability from "./availabilitymodel";
import BarbersAvailability from "../barbers/barbersavavailability.model";

// Restaurant Schema
const RestaurantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'RESTAURANT ERROR: The name is required'],
        unique: true,
        maxLength: [40, 'RESTAURANT ERROR: The name must not be longer than 40 chars'],
    },
    slug: String,
    menu: {
        type: String,
        required: [true, 'RESTAURANT ERROR: Menu is required']
    },
    imageCover: {
        type: String,
        required: [true, 'RESTAURANT ERROR: Image cover is required']
    },
    /*location: {
        type: {
            type: String,
            default: 'Point',
            enum: ['Point'],
            required: false
        },
        coordinates: {
            type: [Number],
            required: false,
            validate: {
                validator: function(coords: Number[]) {
                    return coords.length === 2;
                },
                message: 'Coordinates must contain exactly 2 numbers [longitude, latitude]'
            }
        },
        
        address: {
            type: String,
            required: false,
        },
        description: {
            type: String,
            required: false
        }
    },
    */
    // Embedded tables for better performance and atomicity
    tables: [{
        tableNumber: {
            type: Number,
            required: true
        },
        chairCount: {
            type: Number,
            required: true,
            min: 1,
            max: 20
        },
        isActive: {
            type: Boolean,
            default: true
        }
    }],
    // Operating hours
  
    // Days restaurant is open
    operatingDays: {
        type: [String],
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    operatingTime : {
        type : [String],
         validate: {
                validator: function(operatingTime: String[]) {
                    return operatingTime.length === 2;
                },
                message: 'The operating time must contain opening and closing 09:00 - 23 : 30'
            }
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Table Availability Schema - This represents specific time slots


// Compound index for efficient queries


// Reservation Schema


// Virtual for user's favorite restaurants

// Virtual for restaurant's reservations
/*
RestaurantSchema.virtual('reservations', {
    ref: 'Reservation',
    localField: '_id',
    foreignField: 'restaurant' //name of the field in the other schema pointing to this schema
});
*/

// Virtual for restaurant's availability
RestaurantSchema.virtual('availabilities', {
    ref: 'Availability',
    localField: '_id',
    foreignField: 'restaurant'
});

// Pre-save middleware to generate slug
RestaurantSchema.pre('save', function(next) {
    if (this.isModified('name')) {
        this.slug = this.name.toLowerCase().replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-');
    }
    next();
});

// Static method to ensure availability exists for a specific date and return all for that date
// Remove this line from the static method:
// const Availability = mongoose.model('Availability');

// Use the imported Availability model directly instead
RestaurantSchema.statics.ensureAndGetAvailabilitiesForDate = async function(restaurantId, date, timeSlots = ['13:00', '20:00', '21:00']) {
    const Restaurant = this;
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) throw new Error('Restaurant not found');
    
    const start = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const end = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 1));


    const dayName = start.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    if (!restaurant.operatingDays.includes(dayName)) return;

    // Find all existing availabilities for this restaurant/date
    const existingAvailabilities = await Availability.find({
        restaurant: restaurantId,
        date: { $gte: start, $lt: end }
    });
    // Build a set for quick lookup
    const existingSet = new Set(
        existingAvailabilities.map(a => `${(a as any).tableNumber}|${(a as any).timeSlot}`)
    );
 
    const availabilitiesToCreate = [];
    for (const table of restaurant.tables) {
        for (const timeSlot of timeSlots) {
            const key = `${table.tableNumber}|${timeSlot}`;
            if (!existingSet.has(key)) {
                availabilitiesToCreate.push({
                    restaurant: restaurant._id,
                    tableNumber: table.tableNumber,
                    chairCount: table.chairCount, // Ensure chairCount is set
                    date: start,
                    timeSlot,
                    isAvailable: true
                });
            }
        }
    }
     console.log('lets seeeee',availabilitiesToCreate)
    if (availabilitiesToCreate.length > 0) {
        try {
          await Availability.insertMany(availabilitiesToCreate.map(a => ({
                ...a,
                createdAt : new Date(),

            })), { 
                ordered: false,
            });
        } catch (error) {
            if (error && (error as any).code !== 11000) throw error;
        }
    }
};

// Fetch a restaurant with availabilities for a specific date, ensuring they exist
RestaurantSchema.statics.getRestaurantWithAvailabilitiesForDate = async function(restaurantId, date, timeSlots = ['13:00', '20:00', '21:00']) {
    // Use 'this' to call the static method to avoid type issues
    await (this as any).ensureAndGetAvailabilitiesForDate(restaurantId, date, timeSlots);
    const start = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const end = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 1));

    const restaurant = await this.findById(restaurantId)
        .populate({
            path: 'availabilities',
            match: { date: { $gte: start, $lt: end } }
        });
    return restaurant;
};

// Models

export interface RestaurantModel extends Model<any> {
  getRestaurantWithAvailabilitiesForDate(
    restaurantId: string,
    date: Date,
    timeSlots?: string[]
  ): Promise<any>;
}

const Restaurant = mongoose.model<any, RestaurantModel>("Restaurant", RestaurantSchema);
export default Restaurant;