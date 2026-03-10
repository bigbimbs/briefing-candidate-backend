export interface CandidateSummaryInput {
  candidateId: string;
  documents: Array<{ rawText: string; fileName: string; documentType: string }>;
}

export interface CandidateSummaryOutput {
  score: number;
  strengths: string[];
  concerns: string[];
  summary: string;
  recommendedDecision: string;
}

export const SUMMARIZATION_PROVIDER = 'SummarizationProvider';

export interface SummarizationProvider {
  generateCandidateSummary(
    input: CandidateSummaryInput,
  ): Promise<CandidateSummaryOutput>;
}
