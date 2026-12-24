import mongoose, { Schema, Document } from 'mongoose';
import { OutputFormat } from '../types';

// Generated file document interface
export interface IGeneratedFileDocument extends Document {
  _id: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  format: OutputFormat;
  fileName: string;
  fileSize: number;
  s3Key: string;
  downloadUrl?: string;
  urlExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Generated file schema
const generatedFileSchema = new Schema<IGeneratedFileDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
    },
    format: {
      type: String,
      enum: ['pdf', 'docx', 'json', 'csv', 'txt'],
      required: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },
    s3Key: {
      type: String,
      required: true,
      unique: true,
    },
    downloadUrl: {
      type: String,
      trim: true,
    },
    // Not named `expiresAt`: existing databases have a TTL index on that name, which deletes the record but not its stored file
    urlExpiresAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_: unknown, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.generationId = String(ret.generationId);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for performance (s3Key index auto-created by unique: true)
generatedFileSchema.index({ generationId: 1, format: 1 });

export const GeneratedFile = mongoose.model<IGeneratedFileDocument>(
  'GeneratedFile',
  generatedFileSchema
);
export default GeneratedFile;
