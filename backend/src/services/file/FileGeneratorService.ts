import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { IQuestionDocument } from '../../models';
import { getStorageProvider } from '../../providers/cloud';
import { OutputFormat } from '../../types';
import { generateId } from '../../utils';
// config not used - output formats configured elsewhere
import logger from '../../config/logger';

/**
 * File generation options
 */
export interface FileGenerationOptions {
  title?: string;
  includeAnswers?: boolean;
  includeExplanations?: boolean;
  questionsPerPage?: number;
}

/**
 * Generated file info
 */
export interface GeneratedFileInfo {
  fileName: string;
  format: OutputFormat;
  s3Key: string;
  fileSize: number;
  downloadUrl?: string;
}

/**
 * File Generator Service
 * Generates output files in various formats
 */
export class FileGeneratorService {
  private static instance: FileGeneratorService;

  private constructor() {}

  public static getInstance(): FileGeneratorService {
    if (!FileGeneratorService.instance) {
      FileGeneratorService.instance = new FileGeneratorService();
    }
    return FileGeneratorService.instance;
  }

  /**
   * Generate files in specified formats
   */
  async generateFiles(
    generationId: string,
    questions: IQuestionDocument[],
    formats: OutputFormat[],
    options: FileGenerationOptions = {}
  ): Promise<GeneratedFileInfo[]> {
    logger.info(`Generating files for generation: ${generationId}`);

    const results: GeneratedFileInfo[] = [];

    for (const format of formats) {
      try {
        const result = await this.generateFile(generationId, questions, format, options);
        results.push(result);
      } catch (error) {
        logger.error(`Failed to generate ${format} file:`, error);
      }
    }

    return results;
  }

  /**
   * Generate a single file
   */
  async generateFile(
    generationId: string,
    questions: IQuestionDocument[],
    format: OutputFormat,
    options: FileGenerationOptions = {}
  ): Promise<GeneratedFileInfo> {
    let buffer: Buffer;
    let contentType: string;
    let extension: string;

    switch (format) {
      case 'pdf':
        buffer = await this.generatePDF(questions, options);
        contentType = 'application/pdf';
        extension = 'pdf';
        break;
      case 'docx':
        buffer = await this.generateDOCX(questions, options);
        contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        extension = 'docx';
        break;
      case 'json':
        buffer = this.generateJSON(questions, options);
        contentType = 'application/json';
        extension = 'json';
        break;
      case 'csv':
        buffer = this.generateCSV(questions, options);
        contentType = 'text/csv';
        extension = 'csv';
        break;
      case 'txt':
        buffer = this.generateTXT(questions, options);
        contentType = 'text/plain';
        extension = 'txt';
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }

    // Upload to storage
    const fileName = `questionify_${generationId}_${generateId().substring(0, 8)}.${extension}`;
    const s3Key = `generations/${generationId}/${fileName}`;

    try {
      const storage = getStorageProvider();
      await storage.upload(s3Key, buffer, contentType);
      
      // Generate download URL
      const downloadUrl = await storage.getSignedUrl(s3Key, 3600);

      return {
        fileName,
        format,
        s3Key,
        fileSize: buffer.length,
        downloadUrl,
      };
    } catch (_error) {
      logger.warn('Storage not available, returning buffer info only');
      return {
        fileName,
        format,
        s3Key,
        fileSize: buffer.length,
      };
    }
  }

  /**
   * Generate PDF file
   */
  private async generatePDF(
    questions: IQuestionDocument[],
    options: FileGenerationOptions
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument({ margin: 50 });

      doc.on('data', chunks.push.bind(chunks));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Title
      doc
        .fontSize(24)
        .font('Helvetica-Bold')
        .text(options.title || 'Assessment Questions', { align: 'center' });

      doc.moveDown(2);

      // Questions
      questions.forEach((question, index) => {
        // Question number and content
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .text(`${index + 1}. `, { continued: true })
          .font('Helvetica')
          .text(question.content);

        doc.moveDown(0.5);

        // Difficulty and type
        doc
          .fontSize(10)
          .fillColor('gray')
          .text(`Type: ${question.type} | Difficulty: ${question.difficulty} | Concept: ${question.concept}`)
          .fillColor('black');

        doc.moveDown(0.5);

        // Options for MCQ
        if (question.type === 'mcq' && question.options) {
          question.options.forEach((option, optIndex) => {
            const letter = String.fromCharCode(65 + optIndex);
            doc
              .fontSize(11)
              .text(`   ${letter}. ${option.text}`);
          });
          doc.moveDown();
        }

        // Answer section
        if (options.includeAnswers) {
          doc.moveDown(0.5);
          doc
            .fontSize(10)
            .font('Helvetica-Bold')
            .fillColor('green')
            .text('Answer: ', { continued: true })
            .font('Helvetica')
            .fillColor('black');

          if (question.type === 'mcq' && question.options) {
            const correctOption = question.options.find(o => o.isCorrect);
            const correctIndex = question.options.findIndex(o => o.isCorrect);
            const letter = String.fromCharCode(65 + correctIndex);
            doc.text(`${letter}. ${correctOption?.text || ''}`);
          } else if (question.correctAnswer) {
            doc.text(question.correctAnswer);
          }

          // Explanation
          if (options.includeExplanations && question.explanation) {
            doc.moveDown(0.5);
            doc
              .fontSize(10)
              .font('Helvetica-Oblique')
              .text(`Explanation: ${question.explanation}`)
              .font('Helvetica');
          }
        }

        doc.moveDown(1.5);

        // Page break if needed
        if (index < questions.length - 1 && doc.y > 700) {
          doc.addPage();
        }
      });

      doc.end();
    });
  }

  /**
   * Generate DOCX file
   */
  private async generateDOCX(
    questions: IQuestionDocument[],
    options: FileGenerationOptions
  ): Promise<Buffer> {
    const children: Paragraph[] = [];

    // Title
    children.push(
      new Paragraph({
        text: options.title || 'Assessment Questions',
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
      })
    );

    children.push(new Paragraph({ text: '' })); // Spacing

    // Questions
    questions.forEach((question, index) => {
      // Question
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${index + 1}. `, bold: true }),
            new TextRun({ text: question.content }),
          ],
        })
      );

      // Metadata
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Type: ${question.type} | Difficulty: ${question.difficulty} | Concept: ${question.concept}`,
              color: '666666',
              size: 20,
            }),
          ],
        })
      );

      // Options for MCQ
      if (question.type === 'mcq' && question.options) {
        question.options.forEach((option, optIndex) => {
          const letter = String.fromCharCode(65 + optIndex);
          children.push(
            new Paragraph({
              text: `    ${letter}. ${option.text}`,
              indent: { left: 720 },
            })
          );
        });
      }

      // Answer
      if (options.includeAnswers) {
        children.push(new Paragraph({ text: '' }));
        
        let answerText = '';
        if (question.type === 'mcq' && question.options) {
          const correctIndex = question.options.findIndex(o => o.isCorrect);
          const letter = String.fromCharCode(65 + correctIndex);
          const correctOption = question.options.find(o => o.isCorrect);
          answerText = `${letter}. ${correctOption?.text || ''}`;
        } else {
          answerText = question.correctAnswer || '';
        }

        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: 'Answer: ', bold: true, color: '228B22' }),
              new TextRun({ text: answerText }),
            ],
          })
        );

        // Explanation
        if (options.includeExplanations && question.explanation) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({ text: `Explanation: ${question.explanation}`, italics: true }),
              ],
            })
          );
        }
      }

      children.push(new Paragraph({ text: '' })); // Spacing
    });

    const doc = new Document({
      sections: [{ children }],
    });

    return Packer.toBuffer(doc);
  }

  /**
   * Generate JSON file
   */
  private generateJSON(
    questions: IQuestionDocument[],
    options: FileGenerationOptions
  ): Buffer {
    const data = {
      title: options.title || 'Assessment Questions',
      generatedAt: new Date().toISOString(),
      questionCount: questions.length,
      questions: questions.map((q, index) => {
        const questionData: Record<string, unknown> = {
          number: index + 1,
          content: q.content,
          type: q.type,
          difficulty: q.difficulty,
          concept: q.concept,
        };

        if (q.type === 'mcq' && q.options) {
          questionData.options = q.options.map((o, i) => ({
            letter: String.fromCharCode(65 + i),
            text: o.text,
            ...(options.includeAnswers && { isCorrect: o.isCorrect }),
          }));
        }

        if (options.includeAnswers) {
          if (q.type === 'mcq' && q.options) {
            const i = q.options.findIndex(o => o.isCorrect);
            questionData.correctAnswer = String.fromCharCode(65 + i);
          } else {
            questionData.correctAnswer = q.correctAnswer;
          }
        }

        if (options.includeExplanations && q.explanation) {
          questionData.explanation = q.explanation;
        }

        return questionData;
      }),
    };

    return Buffer.from(JSON.stringify(data, null, 2), 'utf-8');
  }

  /**
   * Generate CSV file
   */
  private generateCSV(
    questions: IQuestionDocument[],
    options: FileGenerationOptions
  ): Buffer {
    const headers = ['Number', 'Question', 'Type', 'Difficulty', 'Concept'];
    
    if (options.includeAnswers) {
      headers.push('Answer');
    }
    if (options.includeExplanations) {
      headers.push('Explanation');
    }
    
    // Add option columns for MCQ
    headers.push('Option A', 'Option B', 'Option C', 'Option D');

    const rows = [headers.join(',')];

    questions.forEach((q, index) => {
      const row: string[] = [
        String(index + 1),
        `"${q.content.replace(/"/g, '""')}"`,
        q.type,
        q.difficulty,
        `"${q.concept.replace(/"/g, '""')}"`,
      ];

      if (options.includeAnswers) {
        let answer = '';
        if (q.type === 'mcq' && q.options) {
          const i = q.options.findIndex(o => o.isCorrect);
          answer = String.fromCharCode(65 + i);
        } else {
          answer = q.correctAnswer || '';
        }
        row.push(`"${answer.replace(/"/g, '""')}"`);
      }

      if (options.includeExplanations) {
        row.push(`"${(q.explanation || '').replace(/"/g, '""')}"`);
      }

      // Options
      const opts = q.options || [];
      for (let i = 0; i < 4; i++) {
        row.push(`"${(opts[i]?.text || '').replace(/"/g, '""')}"`);
      }

      rows.push(row.join(','));
    });

    return Buffer.from(rows.join('\n'), 'utf-8');
  }

  /**
   * Generate plain text file
   */
  private generateTXT(
    questions: IQuestionDocument[],
    options: FileGenerationOptions
  ): Buffer {
    const lines: string[] = [];

    lines.push(options.title || 'Assessment Questions');
    lines.push('='.repeat(50));
    lines.push('');

    questions.forEach((q, index) => {
      lines.push(`${index + 1}. ${q.content}`);
      lines.push(`   [${q.type.toUpperCase()}] [${q.difficulty.toUpperCase()}] [${q.concept}]`);
      lines.push('');

      if (q.type === 'mcq' && q.options) {
        q.options.forEach((opt, i) => {
          const letter = String.fromCharCode(65 + i);
          lines.push(`   ${letter}. ${opt.text}`);
        });
        lines.push('');
      }

      if (options.includeAnswers) {
        let answer = '';
        if (q.type === 'mcq' && q.options) {
          const i = q.options.findIndex(o => o.isCorrect);
          const letter = String.fromCharCode(65 + i);
          const correct = q.options.find(o => o.isCorrect);
          answer = `${letter}. ${correct?.text || ''}`;
        } else {
          answer = q.correctAnswer || '';
        }
        lines.push(`   Answer: ${answer}`);

        if (options.includeExplanations && q.explanation) {
          lines.push(`   Explanation: ${q.explanation}`);
        }
        lines.push('');
      }

      lines.push('-'.repeat(50));
      lines.push('');
    });

    return Buffer.from(lines.join('\n'), 'utf-8');
  }
}

export const fileGeneratorService = FileGeneratorService.getInstance();
export default fileGeneratorService;
