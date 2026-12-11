import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger
    },
    ticketPriceAtBooking: {
      type: Number,
      required: true,
      min: 0
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CANCELLED'],
      required: true,
      default: 'CONFIRMED'
    },
    bookedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    cancelledAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);

export const initializeBookingIndexes = () => Booking.init();

export default Booking;
