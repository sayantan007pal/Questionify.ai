import { Request, Response } from 'express';
import { Question, Generation, GeneratedFile } from '../models';
import { fileGeneratorService } from '../services';
import { getStorageProvider } from '../providers/cloud';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';
import config from '../config';
import mongoose from 'mongoose';

/**
 * Generate output files
 * POST /api/files/generate
 */
export const generateFiles = asyncHandler(async (req: Request, res: Response) => {
  const { generationId, formats, options } = req.body;

  // Verify generation belongs to user and is completed
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
    status: 'completed',
  });

  if (!generation) {
    throw AppError.notFound('Generation not found or not completed');
  }

  // Get questions
  const questions = await Question.find({ generationId }).sort({ order: 1 });

  if (questions.length === 0) {
    throw AppError.badRequest('No questions found for this generation');
  }

  // Generate files
  const fileInfos = await fileGeneratorService.generateFiles(
    generationId,
    questions,
    formats || generation.requirements.outputFormats,
    {
      title: `${generation.requirements.topic} - Assessment Questions`,
      includeAnswers: options?.includeAnswers ?? true,
      includeExplanations: options?.includeExplanations ?? true,
    }
  );

  // Save file records
  const savedFiles = await Promise.all(
    fileInfos.map(async (info) => {
      const file = new GeneratedFile({
        generationId: new mongoose.Types.ObjectId(generationId),
        format: info.format,
        fileName: info.fileName,
        fileSize: info.fileSize,
        s3Key: info.s3Key,
        downloadUrl: info.downloadUrl,
        urlExpiresAt: info.downloadUrl ? new Date(Date.now() + 3600000) : undefined,
      });
      return file.save();
    })
  );

  logger.info(`Files generated for generation: ${generationId}`);

  res.status(201).json({
    success: true,
    data: { files: savedFiles },
    message: 'Files generated successfully',
  });
});

/**
 * Get files for a generation
 * GET /api/files/generation/:generationId
 */
export const getFiles = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  const files = await GeneratedFile.find({ generationId }).sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { files },
  });
});

/**
 * Get download URL for a file
 * GET /api/files/:id/download
 */
export const getDownloadUrl = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const file = await GeneratedFile.findById(id);
  if (!file) {
    throw AppError.notFound('File not found');
  }

  // Verify ownership through generation
  const generation = await Generation.findOne({
    _id: file.generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.forbidden('Access denied');
  }

  // For LocalStack, return a direct download endpoint
  const isLocalStack = config.cloud.provider === 'localstack';
  if (isLocalStack) {
    // Return API endpoint for direct download
    const apiBaseUrl = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5001}`;
    res.json({
      success: true,
      data: {
        downloadUrl: `${apiBaseUrl}/api/files/${id}/stream`,
        expiresAt: new Date(Date.now() + 3600000),
        fileName: file.fileName,
      },
    });
    return;
  }

  // Check if existing URL is still valid
  if (file.downloadUrl && file.urlExpiresAt && file.urlExpiresAt > new Date()) {
    return res.json({
      success: true,
      data: {
        downloadUrl: file.downloadUrl,
        expiresAt: file.urlExpiresAt,
      },
    });
  }

  // Generate new signed URL
  try {
    const storage = getStorageProvider();
    const downloadUrl = await storage.getSignedUrl(file.s3Key, 3600);
    const expiresAt = new Date(Date.now() + 3600000);

    // Update file record
    file.downloadUrl = downloadUrl;
    file.urlExpiresAt = expiresAt;
    await file.save();

    res.json({
      success: true,
      data: {
        downloadUrl,
        expiresAt,
      },
    });
  } catch (error) {
    throw AppError.serviceUnavailable('Unable to generate download URL');
  }
});

/**
 * Stream file directly (for LocalStack development)
 * GET /api/files/:id/stream
 */
export const streamFile = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const file = await GeneratedFile.findById(id);
  if (!file) {
    throw AppError.notFound('File not found');
  }

  // Verify ownership through generation
  const generation = await Generation.findOne({
    _id: file.generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.forbidden('Access denied');
  }

  try {
    const storage = getStorageProvider();
    const buffer = await storage.download(file.s3Key);

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
    res.setHeader('Content-Type', getContentType(file.format));
    res.setHeader('Content-Length', buffer.length);

    res.send(buffer);
  } catch (error) {
    logger.error(`Failed to stream file ${id}:`, error);
    throw AppError.serviceUnavailable('Unable to download file');
  }
});

function getContentType(format: string): string {
  const contentTypes: Record<string, string> = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    json: 'application/json',
    csv: 'text/csv',
    txt: 'text/plain',
  };
  return contentTypes[format] || 'application/octet-stream';
}

/**
 * Delete a file
 * DELETE /api/files/:id
 */
export const deleteFile = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const file = await GeneratedFile.findById(id);
  if (!file) {
    throw AppError.notFound('File not found');
  }

  // Verify ownership
  const generation = await Generation.findOne({
    _id: file.generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.forbidden('Access denied');
  }

  // Delete from storage
  try {
    const storage = getStorageProvider();
    await storage.delete(file.s3Key);
  } catch (error) {
    logger.warn(`Failed to delete file from storage: ${file.s3Key}`);
  }

  // Delete record
  await file.deleteOne();

  logger.info(`File deleted: ${id}`);

  res.json({
    success: true,
    message: 'File deleted successfully',
  });
});
