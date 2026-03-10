import { Injectable } from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  SummarizationProvider,
  CandidateSummaryInput,
  CandidateSummaryOutput,
} from './summarization-provider.interface';

const PROMPT_VERSION = 'v1';

@Injectable()
export class GeminiSummarizationProvider implements SummarizationProvider {
  private readonly genAI: GoogleGenerativeAI | null;
  private readonly modelName: string;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    this.genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
    this.modelName = process.env.GEMINI_MODEL ?? 'gemini-1.5-flash';
  }

  async generateCandidateSummary(
    input: CandidateSummaryInput,
  ): Promise<CandidateSummaryOutput> {
    if (!this.genAI) {
      throw new Error('GEMINI_API_KEY is not set');
    }

    const combinedText = input.documents
      .map(
        (d) =>
          `[${d.documentType}: ${d.fileName}]\n${d.rawText}`,
      )
      .join('\n\n---\n\n');

    const prompt = `You are a recruiter assistant. Analyze the following candidate documents and produce a structured summary.

Return a JSON object with exactly these keys (no extra keys):
- "score": number 1-10 (overall fit)
- "strengths": array of strings (2-5 items)
- "concerns": array of strings (0-5 items)
- "summary": string (2-4 sentences)
- "recommendedDecision": string (e.g. "Proceed to interview", "Reject", "Strong hire")

Documents:
${combinedText}

Return only valid JSON, no markdown or extra text.`;

    const model = this.genAI.getGenerativeModel({ model: this.modelName });
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    if (!text) {
      throw new Error('Empty response from Gemini');
    }

    const parsed = this.parseStructuredOutput(text);
    return {
      score: parsed.score,
      strengths: parsed.strengths,
      concerns: parsed.concerns,
      summary: parsed.summary,
      recommendedDecision: parsed.recommendedDecision,
    };
  }

  getPromptVersion(): string {
    return PROMPT_VERSION;
  }

  private parseStructuredOutput(text: string): CandidateSummaryOutput {
    const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
    let obj: unknown;
    try {
      obj = JSON.parse(cleaned);
    } catch {
      throw new Error('Invalid JSON from LLM: ' + text.slice(0, 200));
    }
    if (!obj || typeof obj !== 'object') {
      throw new Error('LLM did not return an object');
    }
    const o = obj as Record<string, unknown>;
    const score = typeof o.score === 'number' ? o.score : Number(o.score);
    if (Number.isNaN(score) || score < 1 || score > 10) {
      throw new Error('Invalid score from LLM');
    }
    const strengths = Array.isArray(o.strengths)
      ? o.strengths.filter((s): s is string => typeof s === 'string')
      : [];
    const concerns = Array.isArray(o.concerns)
      ? o.concerns.filter((c): c is string => typeof c === 'string')
      : [];
    const summary = typeof o.summary === 'string' ? o.summary : String(o.summary ?? '');
    const recommendedDecision =
      typeof o.recommendedDecision === 'string'
        ? o.recommendedDecision
        : String(o.recommendedDecision ?? '');
    return {
      score: Math.round(score),
      strengths,
      concerns,
      summary,
      recommendedDecision,
    };
  }
}
