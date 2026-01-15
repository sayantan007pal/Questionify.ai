import mongoose, { Schema, Document } from 'mongoose';
import { MessageRole } from '../types';

// Message interface
export interface IMessageDoc {
  role: MessageRole;
  content: string;
  timestamp: Date;
}

// Clarification status interface
export interface IClarificationStatus {
  roundsCompleted: number;      // Number of user-AI conversation rounds
  aiHasFullContext: boolean;    // AI confirms it has sufficient context
  lastCheckedAt?: Date;         // When AI last checked context sufficiency
}

// Conversation document interface
export interface IConversationDocument extends Document {
  _id: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  messages: IMessageDoc[];
  clarificationStatus: IClarificationStatus;
  createdAt: Date;
  updatedAt: Date;
  addMessage(role: MessageRole, content: string): Promise<IConversationDocument>;
  incrementRound(): Promise<IConversationDocument>;
  setAiHasFullContext(hasContext: boolean): Promise<IConversationDocument>;
  isReadyToGenerate(): boolean;
}

// Message schema
const messageSchema = new Schema<IMessageDoc>(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// Clarification status schema
const clarificationStatusSchema = new Schema<IClarificationStatus>(
  {
    roundsCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },
    aiHasFullContext: {
      type: Boolean,
      default: false,
    },
    lastCheckedAt: {
      type: Date,
    },
  },
  { _id: false }
);

// Conversation schema
const conversationSchema = new Schema<IConversationDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      unique: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
      validate: {
        validator: function (messages: IMessageDoc[]) {
          return messages.length <= 100; // Max 100 messages per conversation
        },
        message: 'Conversation cannot exceed 100 messages',
      },
    },
    clarificationStatus: {
      type: clarificationStatusSchema,
      default: () => ({
        roundsCompleted: 0,
        aiHasFullContext: false,
      }),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret: Record<string, unknown>) => {
        ret.id = (ret._id as mongoose.Types.ObjectId).toString();
        ret.generationId = (ret.generationId as mongoose.Types.ObjectId).toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Instance method to add a message
conversationSchema.methods.addMessage = async function (
  role: MessageRole,
  content: string
): Promise<IConversationDocument> {
  this.messages.push({
    role,
    content,
    timestamp: new Date(),
  });
  return this.save();
};

// Instance method to increment round count (called after user responds)
conversationSchema.methods.incrementRound = async function (): Promise<IConversationDocument> {
  this.clarificationStatus.roundsCompleted += 1;
  return this.save();
};

// Instance method to set AI context confirmation
conversationSchema.methods.setAiHasFullContext = async function (
  hasContext: boolean
): Promise<IConversationDocument> {
  this.clarificationStatus.aiHasFullContext = hasContext;
  this.clarificationStatus.lastCheckedAt = new Date();
  return this.save();
};

// Instance method to check if ready to generate
conversationSchema.methods.isReadyToGenerate = function (): boolean {
  const { roundsCompleted, aiHasFullContext } = this.clarificationStatus;
  // Ready if: 2+ rounds completed OR AI confirms full context
  return roundsCompleted >= 2 || aiHasFullContext === true;
};

// Note: generationId index is auto-created by unique: true in schema

export const Conversation = mongoose.model<IConversationDocument>(
  'Conversation',
  conversationSchema
);
export default Conversation;

