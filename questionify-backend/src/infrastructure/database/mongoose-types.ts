/**
 * Mongoose Type Utilities
 * 
 * Bridges the gap between Mongoose ObjectId types (used internally) and
 * string types (used in API responses after JSON serialization).
 * 
 * Pattern:
 * - Mongoose models store references as ObjectId
 * - toJSON transforms convert ObjectId → string for API responses
 * - Shared types use string (representing the serialized format)
 */

import { Types, Document } from 'mongoose';

// ============================================
// Utility Types
// ============================================

/**
 * Type that accepts either ObjectId or string for flexibility in queries.
 * Mongoose automatically converts string IDs to ObjectId when needed.
 */
export type ObjectIdOrString = Types.ObjectId | string;

/**
 * Converts string reference fields to ObjectId for Mongoose document types.
 * Use this to transform shared API types into Mongoose-compatible types.
 * 
 * @example
 * type IInterviewDocument = WithObjectIdRefs<IInterview, 'candidateId' | 'interviewerId'>;
 */
export type WithObjectIdRefs<T, K extends keyof T> = Omit<T, K | 'id'> & {
  [P in K]: Types.ObjectId | undefined;
};

/**
 * Base interface for Mongoose documents with common fields.
 */
export interface IMongooseDocument {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Schema Definition Helpers
// ============================================

/**
 * Schema definition type for ObjectId reference fields.
 * This helps TypeScript understand that ObjectId schema fields
 * will be serialized to strings in JSON output.
 */
export interface ObjectIdRef {
  type: typeof Types.ObjectId;
  ref: string;
  required?: boolean;
  index?: boolean;
}

/**
 * Helper function to create ObjectId reference field definitions.
 * Provides type-safe schema field creation.
 */
export function objectIdRef(
  refModel: string,
  options: { required?: boolean; index?: boolean } = {}
): ObjectIdRef {
  return {
    type: Types.ObjectId,
    ref: refModel,
    ...options,
  };
}

// ============================================
// Document Type Helpers
// ============================================

/**
 * Creates a Mongoose document type from a base interface.
 * Handles the transformation of 'id' field to '_id'.
 */
export type MongooseDocument<T extends { id: string }> = Omit<T, 'id'> & Document & {
  _id: Types.ObjectId;
};
