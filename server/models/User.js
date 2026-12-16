const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ROLES, default: 'advocate' },
    firmName: { type: String, default: 'Sharma and Associates', trim: true },
    linkedClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
    passwordResetOtpHash: { type: String, select: false, default: null },
    passwordResetOtpExpiresAt: { type: Date, default: null },
    passwordResetOtpAttempts: { type: Number, default: 0 },
    passwordResetRequestedAt: { type: Date, default: null },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetTokenExpiresAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.index({ passwordResetTokenHash: 1 }, { sparse: true });

userSchema.virtual('password').set(function setPassword(password) {
  this._password = password;
});

userSchema.pre('validate', function hashOnValidate(next) {
  if (this._password) {
    if (this._password.length < 8) {
      this.invalidate('password', 'Password must be at least 8 characters');
    }
  } else if (this.isNew && !this.passwordHash) {
    this.invalidate('password', 'Password is required');
  }
  next();
});

userSchema.pre('save', async function hashPassword(next) {
  if (this._password) {
    this.passwordHash = await bcrypt.hash(this._password, 10);
    // Skip on first create so the JWT issued immediately after register/login
    // is not treated as stale. Subsequent changes invalidate older tokens.
    if (!this.isNew) {
      this.passwordChangedAt = new Date();
    }
    this._password = undefined;
  }
  next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.passwordChangedAfterToken = function passwordChangedAfterToken(iat, iatMs) {
  if (!this.passwordChangedAt || (iat == null && iatMs == null)) return false;
  const issuedAtMs = iatMs != null ? Number(iatMs) : Number(iat) * 1000;
  return issuedAtMs < this.passwordChangedAt.getTime();
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    firmName: this.firmName,
    linkedClient: this.linkedClient || null,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
