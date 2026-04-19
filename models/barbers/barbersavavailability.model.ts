import mongoose from "mongoose";

const BarbersAvailabilitySchema = new mongoose.Schema({
    barbers : {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Barbers',
        required: true,
        index: true
    },
    seat : {
        type: Number,
        required: true,
        index: true
    },
    date: {
        type: Date,
        required: true,
        index: true
    },
    timeSlot: {
        type: String,
        required: true,
        enum: ['10:00','10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'], 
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


BarbersAvailabilitySchema.index({ barbers: 1, date: 1, seatNumber: 1, timeSlot: 1 }, { unique: true });
BarbersAvailabilitySchema.index({ barbers: 1, date: 1, isAvailable: 1 });


BarbersAvailabilitySchema.index({ createdAt : 1}, {expireAfterSeconds : 1000})

const BarbersAvailability = mongoose.model('BarbersAvailability', BarbersAvailabilitySchema);
export default BarbersAvailability;