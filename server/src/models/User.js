import mongoose from 'mongoose';
import { toPublicJSON } from './toPublicJSON.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index, so two accounts can never share an email
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    // Only the bcrypt hash is stored. `select: false` leaves it out of queries unless asked for.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, toJSON: { transform: toPublicJSON } },
);

export const User = mongoose.model('User', userSchema);
