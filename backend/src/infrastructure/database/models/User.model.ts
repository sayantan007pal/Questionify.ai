/**
 * User Model - Mongoose Schema
 * 
 * Comprehensive user model with authentication, profile, preferences,
 * subscription management, and usage tracking for the question generation platform.
 */

import mongoose, { Schema, Document, Types } from 'mongoose';

// ============================================
// Type Definitions
// ============================================

export interface IUserProfile {
  name: string;
  organization?: string;
  role?: string;
}

export interface IUserPreferences {
  defaultDifficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  defaultExportFormat: 'json' | 'csv' | 'pdf' | 'docx' | 'moodle' | 'canvas';
  defaultQuestionsPerFile: number;
}

export interface IUserSubscription {
  plan: 'free' | 'pro' | 'enterprise';
  status: 'active' | 'inactive' | 'cancelled' | 'past_due' | 'trialing';
  expiresAt?: Date;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

export interface IUserUsage {
  questionsGenerated: number;
  generationsThisMonth: number;
  lastGenerationAt?: Date;
  monthlyResetAt: Date;
}

export interface IUser {
  email: string;
  passwordHash: string;
  profile: IUserProfile;
  preferences: IUserPreferences;
  subscription: IUserSubscription;
  usage: IUserUsage;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  _id: Types.ObjectId;
  comparePassword(candidatePassword: string): Promise<boolean>;
  getMonthlyUsageRemaining(): number;
  incrementUsage(): Promise<void>;
}

// ============================================
// Sub-Schemas
// ============================================

const userProfileSchema = new Schema<IUserProfile>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    organization: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    role: {
      type: String,
      trim: true,
      maxlength: 100,
    },
  },
  { _id: false }
);

const userPreferencesSchema = new Schema<IUserPreferences>(
  {
    defaultDifficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'mixed'],
      default: 'medium',
    },
    defaultExportFormat: {
      type: String,
      enum: ['json', 'csv', 'pdf', 'docx', 'moodle', 'canvas'],
      default: 'json',
    },
    defaultQuestionsPerFile: {
      type: Number,
      min: 1,
      max: 500,
      default: 20,
    },
  },
  { _id: false }
);

const userSubscriptionSchema = new Schema<IUserSubscription>(
  {
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'cancelled', 'past_due', 'trialing'],
      default: 'active',
    },
    expiresAt: {
      type: Date,
    },
    stripeCustomerId: {
      type: String,
    },
    stripeSubscriptionId: {
      type: String,
    },
  },
  { _id: false }
);

const userUsageSchema = new Schema<IUserUsage>(
  {
    questionsGenerated: {
      type: Number,
      default: 0,
      min: 0,
    },
    generationsThisMonth: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastGenerationAt: {
      type: Date,
    },
    monthlyResetAt: {
      type: Date,
      default: () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth() + 1, 1);
      },
    },
  },
  { _id: false }
);

// ============================================
// Main User Schema
// ============================================

const userSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    profile: {
      type: userProfileSchema,
      required: true,
      default: () => ({ name: '' }),
    },
    preferences: {
      type: userPreferencesSchema,
      default: () => ({}),
    },
    subscription: {
      type: userSubscriptionSchema,
      default: () => ({}),
    },
    usage: {
      type: userUsageSchema,
      default: () => ({}),
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc: Document, ret: Record<string, unknown>) => {
        ret.id = (ret._id as { toString(): string }).toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.emailVerificationToken;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
    },
  }
);

// ============================================
// Indexes
// ============================================

// Email index for authentication lookups
userSchema.index({ email: 1 }, { unique: true });

// Subscription queries
userSchema.index({ 'subscription.plan': 1, 'subscription.status': 1 });
userSchema.index({ 'subscription.expiresAt': 1 });

// Usage tracking queries
userSchema.index({ 'usage.monthlyResetAt': 1 });

// Text search
userSchema.index({ 'profile.name': 'text', email: 'text' });

// ============================================
// Instance Methods
// ============================================

/**
 * Get remaining monthly usage based on subscription plan
 */
userSchema.methods.getMonthlyUsageRemaining = function (): number {
  const limits: Record<string, number> = {
    free: 50,
    pro: 500,
    enterprise: Infinity,
  };
  
  const limit = limits[this.subscription.plan] || 50;
  return Math.max(0, limit - this.usage.generationsThisMonth);
};

/**
 * Increment usage counters and handle monthly reset
 */
userSchema.methods.incrementUsage = async function (): Promise<void> {
  const now = new Date();
  
  // Check if we need to reset monthly counter
  if (now >= this.usage.monthlyResetAt) {
    this.usage.generationsThisMonth = 0;
    this.usage.monthlyResetAt = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  }
  
  this.usage.questionsGenerated += 1;
  this.usage.generationsThisMonth += 1;
  this.usage.lastGenerationAt = now;
  
  await this.save();
};

// ============================================
// Virtuals
// ============================================

userSchema.virtual('generations', {
  ref: 'Generation',
  localField: '_id',
  foreignField: 'userId',
});

// ============================================
// Pre-save Middleware
// ============================================

userSchema.pre('save', function (this: IUserDocument, next: () => void) {
  // Ensure profile.name exists
  if (!this.profile || !this.profile.name) {
    const emailPrefix = this.email.split('@')[0];
    this.profile = this.profile || {} as IUserProfile;
    this.profile.name = this.profile.name || emailPrefix;
  }
  next();
});

// ============================================
// Export Model
// ============================================

export const UserModel = mongoose.model<IUserDocument>('User', userSchema);
