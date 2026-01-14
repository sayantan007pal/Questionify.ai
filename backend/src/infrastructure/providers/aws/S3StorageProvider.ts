/**
 * AWS S3 Storage Provider
 * Implements IStorageProvider for AWS S3 (works with LocalStack)
 */

import type { IStorageProvider } from '../../../core/interfaces';
import { env } from '../../../config';
import { logger } from '../../../shared/utils/logger';

/**
 * S3 Storage Provider Implementation
 * Uses dynamic imports to avoid requiring AWS SDK if not used
 */
export class S3StorageProvider implements IStorageProvider {
  private s3Client: unknown = null;
  private bucketName: string;
  private endpoint?: string;

  constructor() {
    this.bucketName = env.S3_BUCKET_NAME;
    this.endpoint = env.USE_LOCALSTACK ? env.LOCALSTACK_ENDPOINT : undefined;
  }

  private async getClient() {
    if (!this.s3Client) {
      // Dynamic import to avoid requiring SDK if not used
      const { S3Client } = await import('@aws-sdk/client-s3');
      
      this.s3Client = new S3Client({
        region: env.AWS_REGION,
        ...(this.endpoint && {
          endpoint: this.endpoint,
          forcePathStyle: true,
        }),
        credentials: {
          accessKeyId: env.AWS_ACCESS_KEY_ID || 'test',
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY || 'test',
        },
      });
    }
    return this.s3Client;
  }

  async upload(key: string, data: Buffer, contentType?: string): Promise<string> {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();

    await (client as never)[Symbol.for('send')](
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: data,
        ContentType: contentType,
      })
    );

    logger.debug('S3: File uploaded', { bucket: this.bucketName, key });
    return key;
  }

  async download(key: string): Promise<Buffer> {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();

    const response = await (client as never)[Symbol.for('send')](
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      })
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const body = (response as any).Body;
    const chunks: Buffer[] = [];

    for await (const chunk of body) {
      chunks.push(chunk);
    }

    return Buffer.concat(chunks);
  }

  async delete(key: string): Promise<void> {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();

    await (client as never)[Symbol.for('send')](
      new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      })
    );

    logger.debug('S3: File deleted', { bucket: this.bucketName, key });
  }

  async exists(key: string): Promise<boolean> {
    const { HeadObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();

    try {
      await (client as never)[Symbol.for('send')](
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  async getSignedUrl(key: string, expiresIn: number): Promise<string> {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const client = await this.getClient();

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return getSignedUrl(client as any, command, { expiresIn });
  }

  async list(prefix: string): Promise<string[]> {
    const { ListObjectsV2Command } = await import('@aws-sdk/client-s3');
    const client = await this.getClient();

    const response = await (client as never)[Symbol.for('send')](
      new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
      })
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return ((response as any).Contents || []).map((item: { Key: string }) => item.Key);
  }
}
