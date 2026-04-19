import mongoose, { Model, Types } from "mongoose";
import { IReservation } from "../../types/reservation.interface";
import  { findAvailabilityByTableAndTime } from "../../shared/restaurant.functions";

const ReservationSchema = new mongoose.Schema({
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant',
        required: true,
        index: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      //  required: true,
        index: true
    },
    availability: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Availability',
        required: true,
        unique: true // Ensures one reservation per availability slot
    },
    // Denormalized data for quick access (embedded from availability)
    tableID: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        required: true,
        index: true
    },
    timeSlot: {
        type: String,
        required: true,
        enum: ['13:00', '20:00', '21:00']
    },
   /* specificTime: {
        type: String,
        required: true
    },
    */

    // Special requests
    specialRequest: {
        type: String,
        maxLength: [500, 'Special request too long']
    },
    preOrder: {
        type: String,
        maxLength: [1000, 'Pre-order text too long']
    },
    // Reservation status
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'cancelled'],
        default: 'pending',
        index: true
    },
    // Cancellation details
    cancelledAt: Date,
    cancellationReason: String,
    // Payment/deposit info (if applicable)
   
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Reserve a single table for a specific date and time
ReservationSchema.statics.reserveTable = async function(
    restaurantId: string, //string valjda
    tableID: string,
    date,
    timeSlot: string,
    specialRequest?: string,
    preOrder?: string
    /* userId: mongoose.Types.ObjectId,  */
) {
    
    const Availability = mongoose.model('Availability');
    const availabilityID = await findAvailabilityByTableAndTime(restaurantId, tableID, date, timeSlot);
    const availability = await Availability.findByIdAndUpdate(
        availabilityID,
        { isAvailable: false },
        { new: true }
    );
        
    if (!availability) {
        throw new Error('Table is not available for the selected date and timee.');
    }

    // Create the reservation
    const reservation = await this.create({
        restaurant: restaurantId, // Use the restaurantId directly
        availability: availability._id,
        tableID,
        date: availability.date,
        timeSlot: availability.timeSlot,
        specialRequest,
        preOrder,
        status: 'confirmed'
         /*    user: userId, */
    });
    return reservation;
};

// Indexes for efficient queries
ReservationSchema.index({ restaurant: 1, date: 1, status: 1 });
ReservationSchema.index({ user: 1, status: 1 });
ReservationSchema.index({ restaurant: 1, user: 1 });

interface ReservationModel extends Model<IReservation> {
  reserveTable(
    restaurantId: Types.ObjectId,
    tableID: string,
    date: Date,
    timeSlot: string,
    specialRequest?: string,
    preOrder?: string
  ): Promise<IReservation>;
}


const Reservation = mongoose.model<IReservation, ReservationModel>('Reservation', ReservationSchema);
export default Reservation;