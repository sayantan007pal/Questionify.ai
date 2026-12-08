import OpenAI from 'openai';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Embedding-based Similarity Service
 *
 * Computes cosine similarity between a generated coding question
 * and a set of known existing problems to detect plagiarism.
 *
 * Configurable via:
 * - ENABLE_SIMILARITY_CHECK (true/false)
 * - SIMILARITY_THRESHOLD (0-1, default 0.85)
 * - Requires OPENAI_API_KEY for embeddings
 */
export class EmbeddingSimilarityService {
  private static instance: EmbeddingSimilarityService;
  private client: OpenAI | null = null;
  private embeddingModel = 'text-embedding-3-small';

  private constructor() {
    if (config.similarity.enabled && config.llm.openai.apiKey) {
      this.client = new OpenAI({ apiKey: config.llm.openai.apiKey });
    }
  }

  public static getInstance(): EmbeddingSimilarityService {
    if (!EmbeddingSimilarityService.instance) {
      EmbeddingSimilarityService.instance = new EmbeddingSimilarityService();
    }
    return EmbeddingSimilarityService.instance;
  }

  /**
   * Check if similarity service is enabled
   */
  isEnabled(): boolean {
    return config.similarity.enabled && !!this.client;
  }

  /**
   * Compute max cosine similarity between a candidate text and a list of known texts
   * Returns the highest similarity score found (0-1)
   */
  async computeMaxSimilarity(
    candidateText: string,
    knownTexts: string[]
  ): Promise<number> {
    if (!this.isEnabled() || !this.client || knownTexts.length === 0) {
      return 0;
    }

    try {
      // Get all embeddings in one batch
      const textsToEmbed = [candidateText, ...knownTexts.slice(0, 20)]; // Limit to 20 known texts
      const response = await this.client.embeddings.create({
        model: this.embeddingModel,
        input: textsToEmbed,
      });

      const embeddings = response.data.map(d => d.embedding);
      const candidateEmbedding = embeddings[0];
      const knownEmbeddings = embeddings.slice(1);

      // Find max cosine similarity
      let maxSimilarity = 0;
      for (const knownEmbedding of knownEmbeddings) {
        const similarity = this.cosineSimilarity(candidateEmbedding, knownEmbedding);
        if (similarity > maxSimilarity) {
          maxSimilarity = similarity;
        }
      }

      logger.debug(`Similarity check: max score = ${maxSimilarity.toFixed(4)}`);
      return maxSimilarity;
    } catch (error) {
      logger.warn('Similarity check failed:', error);
      return 0;
    }
  }

  /**
   * Check if a question is too similar to known problems
   */
  async isTooSimilar(
    questionTitle: string,
    questionContent: string,
    knownProblems: Array<{ title: string; source: string }>
  ): Promise<{ isSimilar: boolean; score: number }> {
    if (!this.isEnabled() || knownProblems.length === 0) {
      return { isSimilar: false, score: 0 };
    }

    const candidateText = `${questionTitle}: ${questionContent.substring(0, 500)}`;
    const knownTexts = knownProblems.map(p => p.title);

    const score = await this.computeMaxSimilarity(candidateText, knownTexts);
    const threshold = config.similarity.threshold;

    return {
      isSimilar: score >= threshold,
      score,
    };
  }

  /**
   * Compute cosine similarity between two vectors
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

export const embeddingSimilarityService = EmbeddingSimilarityService.getInstance();
export default embeddingSimilarityService;
