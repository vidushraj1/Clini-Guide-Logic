const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userProfileSchema = new mongoose.Schema({
  name: {
      type: String,
      trim: true
    },
  age: {
    type: Number,
    min: [18, 'Age must be 18 or older'],
    max: [120, 'Age seems unrealistic, please verify'],
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
  },
  allergies: {
      type: [String],
      default: [],
      validate: {
          validator: function(arr) {
              return arr.every(item => typeof item === 'string' && item.trim().length > 0);
          },
          message: 'Allergy entries cannot be empty strings.'
      }
  },
  existingMedications: {
      type: [String],
      default: [], 
      validate: {
           validator: function(arr) {
               return arr.every(item => typeof item === 'string' && item.trim().length > 0);
           },
           message: 'Medication entries cannot be empty strings.'
       }
  },
  lifestyle: {
      type: String,
      trim: true
    },
}, { _id: false });

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: [validator.isEmail, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false,
    },
    role: {
      type: String,
      enum: ['patient', 'doctor'],
      required: [true, 'User role (patient or doctor) is required'],
      default: 'patient',
    },
    profile: {
      type: userProfileSchema,
      default: () => ({ allergies: [], existingMedications: [] })
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error); 
  }
});
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) {
       return false;
   }
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;