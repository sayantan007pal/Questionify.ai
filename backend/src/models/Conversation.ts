import mongoose, { Schema, Document } from 'mongoose';
import { MessageRole } from '../types';

// Message interface
export interface IMessageDoc {
  role: MessageRole;
  content: string;
  timestamp: Date;
}

// Conversation document interface
export interface IConversationDocument extends Document {
  _id: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  messages: IMessageDoc[];
  createdAt: Date;
  updatedAt: Date;
  addMessage(role: MessageRole, content: string): Promise<IConversationDocument>;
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
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        ret.generationId = ret.generationId.toString();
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

// Note: generationId index is auto-created by unique: true in schema

export const Conversation = mongoose.model<IConversationDocument>(
  'Conversation',
  conversationSchema
);
export default Conversation;
