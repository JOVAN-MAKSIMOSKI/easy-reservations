import mongoose, { Model } from "mongoose";
import BarbersAvailability from "./barbersavavailability.model";
import { BarberDoc } from "../../types/reservation.interface";

const BarbersSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    slug: String,
    number: {
        type: Number,
        required: true
    },
    seats: [{
        seatNumber: {
            type: Number,
            required: true
        },
        isActive: {
            type: Boolean,
            default: true // holiday or not
        }
    }],
    imageCover: {
        type: String,
        required: [true, "BARBER ERROR: Image cover is required"]
    },
    operatingDays: {
        type: [String],
        enum: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        default: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    },
    operatingTime: {
        type: [String],
        validate: {
            validator: function (operatingTime: String[]) {
                return operatingTime.length === 2;
            },
            message: "The operating time must contain opening and closing (e.g. 09:00 - 23:30)"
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

// Virtual for barber's availabilities
BarbersSchema.virtual("BarbersAvailabilities", {
    ref: "BarbersAvailability",
    localField: "_id",
    foreignField: "barber" // must match field in BarbersAvailability schema
});

// Pre-save middleware to generate slug
BarbersSchema.pre("save", function (next) {
    if (this.isModified("name")) {
        this.slug = this.name
            .toLowerCase()
            .replace(/[^a-zA-Z0-9]/g, "-")
            .replace(/-+/g, "-");
    }
    next();
});

// Static method: ensure availabilities for a barber on a given date
BarbersSchema.statics.ensureAndGetAvailabilitiesForDate = async function (
    barberID: string,
    date: Date,
    timeSlots = [
        "10:00","10:30","11:00","11:30",
        "12:00","12:30","13:00","13:30",
        "14:00","14:30","15:00","15:30",
        "16:00","16:30","17:00"
    ]
) {
    const Barber = this;
    const barber = await Barber.findById(barberID);
    if (!barber) throw new Error("Barber not found");

    const start = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const end = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 1));

    const dayName = start.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
    if (!barber.operatingDays.includes(dayName)) return;

    // Find all existing availabilities for this barber/date
    const existingAvailabilities = await BarbersAvailability.find({
        barber: barberID,
        date: { $gte: start, $lt: end }
    });

    const existingSet = new Set(
        existingAvailabilities.map(a => `${(a as any).seatNumber}|${(a as any).timeSlot}`)
    );

    const availabilitiesToCreate: any[] = [];
    for (const seat of barber.seats) {
        for (const timeSlot of timeSlots) {
            const key = `${seat.seatNumber}|${timeSlot}`;
            if (!existingSet.has(key)) {
                availabilitiesToCreate.push({
                    barbers: barber._id,
                    seat: seat.seatNumber,
                    date: start,
                    timeSlot,
                    isAvailable: true
                });
            }
        }
    }
// console.log(availabilitiesToCreate)
    if (availabilitiesToCreate.length > 0) {
        try {
           const result = await BarbersAvailability.insertMany(
                availabilitiesToCreate.map(a => ({
                    ...a,
                    createdAt: new Date()
                })),
                
            );
            console.log("Inserted availabilities:", result.length);
        } catch (error) {
            if (error && (error as any).code !== 11000) throw error;
        }
    }
    else{
        console.log('no new availabilities to be created')
    }
};

// Static method: fetch barber with availabilities for a date
BarbersSchema.statics.getBarbersWithAvailabilitiesForDate = async function (
    barberID: string,
    date: Date,
    timeSlots = [
        "10:00","10:30","11:00","11:30",
        "12:00","12:30","13:00","13:30",
        "14:00","14:30","15:00","15:30",
        "16:00","16:30","17:00"
    ]
) {
    await (this as any).ensureAndGetAvailabilitiesForDate(barberID, date, timeSlots);

    const start = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const end = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 1));

    const barber = await this.findById(barberID)
        .populate({
            path: "BarbersAvailabilities",
            match: { date: { $gte: start, $lt: end } }
        });

    return barber;
};

export interface BarbersModel extends Model<any> {
    getBarbersWithAvailabilitiesForDate(
        barberId: string,
        date: Date,
        timeSlots?: string[]
    ): Promise<any>;
}

const Barbers = mongoose.model<BarberDoc, BarbersModel>("Barbers", BarbersSchema);
export default Barbers;
