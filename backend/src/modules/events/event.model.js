import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    venue: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    dateTime: {
      type: Date,
      required: true
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Seats available must be a non-negative safe integer.'
      }
    },
    imageUrl: {
      type: String,
      trim: true
    },
    deletedAt: {
      type: Date,
      default: null
    },
    archived: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

eventSchema.index({ dateTime: 1 });

const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);

export const initializeEventIndexes = () => Event.init();

export default Event;
