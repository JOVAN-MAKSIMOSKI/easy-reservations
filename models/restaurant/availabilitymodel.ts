import mongoose from "mongoose";

const AvailabilitySchema = new mongoose.Schema({
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant',
        required: true,
        index: true
    },
     tableNumber: {
        type: Number,
        required: true,
        index: true
    },
    chairCount: {
    type: Number,
    required: true,
    index : true
},
  /* tableId : {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant.tables',
    required: true,
    index: true
   },
   */
    date: {
        type: Date,
        required: true,
        index: true
    },
    timeSlot: {
        type: String,
        required: true,
        enum: ['13:00', '20:00', '21:00'], 
        index: true
    },
  /*  specificTime: {
        type: String, // Format: "HH:MM"
        required: true,
        validate: {
            validator: function(time: string) {
                return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);
            },
            message: 'Time must be in HH:MM format'
        }
    },
    */
    isAvailable: {
        type: Boolean,
        default: true,
        index: true
    },
    // Who made this availability slot unavailable (for tracking) only available to admin
    unavailableBy: {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
    },
   

    // Special notes for this time slot
    notes: String
}, 
{
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});




AvailabilitySchema.index({ restaurant: 1, date: 1, tableNumber: 1, timeSlot: 1 }, { unique: true });
AvailabilitySchema.index({ restaurant: 1, date: 1, isAvailable: 1 });


AvailabilitySchema.index({ createdAt : 1}, {expireAfterSeconds : 1000})


/*
AvailabilitySchema.statics.findAvailableSlots = function(
    restaurantId: mongoose.Types.ObjectId,
    date: Date
) {
    return this.aggregate([
        {
            $match: {
                restaurant: restaurantId,
                date: {
                    $gte: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
                    $lt: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
                },
                isAvailable: true
            }
        },
        {
            $lookup: {
                from: 'restaurants',
                localField: 'restaurant',
                foreignField: '_id',
                as: 'restaurantInfo'
            }
        },
        {
            $unwind: '$restaurantInfo'
        },
        {
            $addFields: {
                tableInfo: {
                    $arrayElemAt: [
                        {
                            $filter: {
                                input: '$restaurantInfo.tables',
                                as: 'table',
                                cond: { $eq: ['$$table.tableNumber', '$tableNumber'] }
                            }
                        },
                        0
                    ]
                }
            }
        },
        {
            $match: {
                'tableInfo.isActive': true
            }
        },
        {
            $sort: { specificTime: 1, tableNumber: 1 }
        }
    ]);
};

*/




const Availability = mongoose.model('Availability', AvailabilitySchema);
export default Availability;