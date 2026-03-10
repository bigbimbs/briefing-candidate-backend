import {
  CandidateSummaryInput,
  CandidateSummaryOutput,
  SummarizationProvider,
} from './summarization-provider.interface';

/**
 * Fake provider for tests. No live API calls.
 */
export class FakeSummarizationProvider implements SummarizationProvider {
  async generateCandidateSummary(
    input: CandidateSummaryInput,
  ): Promise<CandidateSummaryOutput> {
    return {
      score: 7,
      strengths: ['Relevant experience', 'Clear communication'],
      concerns: ['Short tenure at last role'],
      summary: 'Candidate appears suitable for the role based on documents.',
      recommendedDecision: 'Proceed to interview',
    };
  }
}
