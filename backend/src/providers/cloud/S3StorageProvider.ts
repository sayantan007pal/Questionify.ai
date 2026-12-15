import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';
import { IStorageProvider } from './CloudProvider';
import config from '../../config';
import logger from '../../config/logger';

/**
 * AWS S3 Storage Provider
 * Works with both AWS S3 and LocalStack
 */
export class S3StorageProvider implements IStorageProvider {
  readonly name = 's3';
  private client: S3Client;
  private bucketName: string;

  constructor() {
    this.bucketName = config.storage.bucketName;
    
    const isLocalStack = config.cloud.provider === 'localstack';
    const endpoint = config.storage.endpoint ?? (isLocalStack ? config.cloud.localstack.endpoint : undefined);
    const { accessKeyId, secretAccessKey } = config.cloud.aws;

    this.client = new S3Client({
      region: config.cloud.aws.region,
      // LocalStack accepts any key; anywhere else a missing key must fail loudly, so fall back to the SDK's own lookup
      credentials: accessKeyId && secretAccessKey
        ? { accessKeyId, secretAccessKey }
        : isLocalStack ? { accessKeyId: 'test', secretAccessKey: 'test' } : undefined,
      // Non-AWS S3 services (LocalStack, Oracle, MinIO...) address buckets by path, not by subdomain,
      // and many reject the checksum headers the SDK adds by default since 3.729
      ...(endpoint && {
        endpoint,
        forcePathStyle: true,
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
      }),
    });
  }

  isAvailable(): boolean {
    return !!this.bucketName;
  }

  async upload(
    key: string,
    body: Buffer | Readable | string,
    contentType: string
  ): Promise<string> {
    try {
      logger.debug(`S3: Uploading file to ${key}`);

      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: body,
          ContentType: contentType,
        })
      );

      return key;
    } catch (error) {
      logger.error(`S3: Upload failed for ${key}`, error);
      throw error;
    }
  }

  async download(key: string): Promise<Buffer> {
    try {
      logger.debug(`S3: Downloading file from ${key}`);

      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        })
      );

      if (!response.Body) {
        throw new Error(`S3: Empty response body for ${key}`);
      }

      // Convert stream to buffer
      const stream = response.Body as Readable;
      const chunks: Buffer[] = [];
      
      for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
      }
      
      return Buffer.concat(chunks);
    } catch (error) {
      logger.error(`S3: Download failed for ${key}`, error);
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      logger.debug(`S3: Deleting file ${key}`);

      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        })
      );
    } catch (error) {
      logger.error(`S3: Delete failed for ${key}`, error);
      throw error;
    }
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      logger.debug(`S3: Generating signed URL for ${key}`);

      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const url = await getSignedUrl(this.client, command, { expiresIn });
      return url;
    } catch (error) {
      logger.error(`S3: Failed to generate signed URL for ${key}`, error);
      throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        })
      );
      return true;
    } catch (error) {
      return false;
    }
  }
}

export default S3StorageProvider;
