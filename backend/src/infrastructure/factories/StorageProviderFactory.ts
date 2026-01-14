/**
 * Storage Provider Factory
 * Implements Factory Pattern for cloud-agnostic storage
 * Follows Dependency Inversion Principle (DIP)
 */

import type { IStorageProvider } from '../../../core/interfaces';
import { env } from '../../../config';
import { S3StorageProvider } from '../aws';
import { GCSStorageProvider } from '../gcp';
import { AzureBlobStorageProvider } from '../azure';

export type CloudProvider = 'aws' | 'gcp' | 'azure';

/**
 * Factory for creating cloud-agnostic storage providers
 * Switch providers by changing CLOUD_PROVIDER environment variable
 */
export class StorageProviderFactory {
  private static instance: IStorageProvider | null = null;

  /**
   * Get the storage provider instance (singleton)
   */
  static getProvider(): IStorageProvider {
    if (!this.instance) {
      this.instance = this.createProvider(env.CLOUD_PROVIDER as CloudProvider);
    }
    return this.instance;
  }

  /**
   * Create a new storage provider based on the provider type
   */
  static createProvider(provider: CloudProvider): IStorageProvider {
    switch (provider) {
      case 'aws':
        return new S3StorageProvider();
      case 'gcp':
        return new GCSStorageProvider();
      case 'azure':
        return new AzureBlobStorageProvider();
      default:
        throw new Error(`Unsupported storage provider: ${provider}`);
    }
  }

  /**
   * Reset the singleton instance (useful for testing)
   */
  static resetInstance(): void {
    this.instance = null;
  }
}
