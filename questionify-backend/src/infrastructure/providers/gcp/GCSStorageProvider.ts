/**
 * GCP Storage Provider Placeholder
 * Implements IStorageProvider for Google Cloud Storage
 * 
 * This is a placeholder for future GCP implementation.
 * Replace with actual GCP SDK calls when needed.
 */

import type { IStorageProvider } from '../../../core/interfaces';

export class GCSStorageProvider implements IStorageProvider {
  constructor() {
    // TODO: Initialize GCS client when needed
  }

  async upload(_key: string, _data: Buffer, _contentType?: string): Promise<string> {
    throw new Error('GCS provider not implemented yet');
  }

  async download(_key: string): Promise<Buffer> {
    throw new Error('GCS provider not implemented yet');
  }

  async delete(_key: string): Promise<void> {
    throw new Error('GCS provider not implemented yet');
  }

  async exists(_key: string): Promise<boolean> {
    throw new Error('GCS provider not implemented yet');
  }

  async getSignedUrl(_key: string, _expiresIn: number): Promise<string> {
    throw new Error('GCS provider not implemented yet');
  }

  async list(_prefix: string): Promise<string[]> {
    throw new Error('GCS provider not implemented yet');
  }
}
