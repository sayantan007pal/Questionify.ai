/**
 * Storage Provider Interface
 * Implements Interface Segregation Principle (ISP)
 * Abstracts cloud storage operations for cloud-agnostic design
 */

export interface IStorageProvider {
  /**
   * Upload a file to storage
   * @param key - The storage key/path for the file
   * @param data - The file data as Buffer
   * @param contentType - MIME type of the file
   * @returns The URL or key of the uploaded file
   */
  upload(key: string, data: Buffer, contentType?: string): Promise<string>;

  /**
   * Download a file from storage
   * @param key - The storage key/path of the file
   * @returns The file data as Buffer
   */
  download(key: string): Promise<Buffer>;

  /**
   * Delete a file from storage
   * @param key - The storage key/path of the file
   */
  delete(key: string): Promise<void>;

  /**
   * Check if a file exists in storage
   * @param key - The storage key/path of the file
   * @returns True if the file exists
   */
  exists(key: string): Promise<boolean>;

  /**
   * Get a signed URL for temporary access to a file
   * @param key - The storage key/path of the file
   * @param expiresIn - Expiration time in seconds
   * @returns A signed URL
   */
  getSignedUrl(key: string, expiresIn: number): Promise<string>;

  /**
   * List files in a directory/prefix
   * @param prefix - The prefix/directory to list
   * @returns Array of file keys
   */
  list(prefix: string): Promise<string[]>;
}
