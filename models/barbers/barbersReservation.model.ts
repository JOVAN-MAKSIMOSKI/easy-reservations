import mongoose, { Model, Types } from "mongoose";
import { IBReservation } from "../../types/reservation.interface";
import { findBarbersAvailabilityBySeatAndTime } from "../../shared/restaurant.functions";



const BarbersReservationSchema = new mongoose.Schema({
    barbers : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Barbers',
        required : true,
        index : true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      //  required: true,
        index: true
    },
    availability: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'BarbersAvailability',
        required: true,
        unique: true // Ensures one reservation per availability slot
    },
    // Denormalized data for quick access (embedded from availability)
    seatID: {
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
        enum: ['10:00','10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'], 
    },
   /* specificTime: {
        type: String,
        required: true
    },
    */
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

// Reserve a single table for a specific date and 
 BarbersReservationSchema.statics.reserveBarber = async function(
    barbersID: string,
    seatID: string,
    date,
    timeSlot: string,
    /* userId: mongoose.Types.ObjectId,  */
) {
    
    const Availability = mongoose.model('BarbersAvailability');
    const availabilityID = await findBarbersAvailabilityBySeatAndTime(barbersID, seatID, date, timeSlot);
    const availability = await Availability.findByIdAndUpdate(
        availabilityID,
        { isAvailable: false },
        { new: true }
    );
        
    if (!availability) {
        throw new Error('Seat is not available for the selected date and time.');
    }

    // Create the reservation
    const reservation = await this.create({
        barbers : barbersID,
        availability: availability._id,
        seatID,
        date: availability.date,
        timeSlot: availability.timeSlot,
      //  status: 'confirmed'
         /*    user: userId, */
    });
    return reservation;
};

// Indexes for efficient queries
BarbersReservationSchema.index({ barbers: 1, date: 1, status: 1 });
BarbersReservationSchema.index({ user: 1, status: 1 });
BarbersReservationSchema.index({ barbers: 1, user: 1 });

interface BarbersReservationModel extends Model<IBReservation> {
  reserveBarber(
    barbersID: Types.ObjectId,
    seatID: string,
    date: Date,
    timeSlot: string,
  ): Promise<IBReservation>;
}


const BarbersReservation = mongoose.model<IBReservation, BarbersReservationModel>('BarbersReservation', BarbersReservationSchema);
export default BarbersReservation;

