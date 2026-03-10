import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { CandidateDocument } from '../entities/candidate-document.entity';
import {
  SUMMARIZATION_PROVIDER,
  SummarizationProvider,
} from '../providers/summarization/summarization-provider.interface';
import { GeminiSummarizationProvider } from '../providers/summarization/gemini-summarization.provider';

interface SummaryJobPayload {
  summaryId: string;
  candidateId: string;
}

@Processor('summary-generation')
@Injectable()
export class SummaryGenerationProcessor extends WorkerHost {
  constructor(
    @InjectRepository(CandidateSummary)
    private readonly summaryRepo: Repository<CandidateSummary>,
    @InjectRepository(CandidateDocument)
    private readonly documentRepo: Repository<CandidateDocument>,
    @Inject(SUMMARIZATION_PROVIDER)
    private readonly provider: SummarizationProvider,
  ) {
    super();
  }

  async process(job: Job<SummaryJobPayload>): Promise<void> {
    const { summaryId, candidateId } = job.data;
    const summary = await this.summaryRepo.findOne({
      where: { id: summaryId, candidateId },
    });
    if (!summary || summary.status !== 'pending') {
      return;
    }

    const documents = await this.documentRepo.find({
      where: { candidateId },
      order: { uploadedAt: 'ASC' },
    });
    if (documents.length === 0) {
      summary.status = 'failed';
      summary.errorMessage = 'No documents found for candidate';
      await this.summaryRepo.save(summary);
      return;
    }

    try {
      const output = await this.provider.generateCandidateSummary({
        candidateId,
        documents: documents.map((d) => ({
          rawText: d.rawText,
          fileName: d.fileName,
          documentType: d.documentType,
        })),
      });

      summary.status = 'completed';
      summary.score = output.score;
      summary.strengths = output.strengths;
      summary.concerns = output.concerns;
      summary.summary = output.summary;
      summary.recommendedDecision = output.recommendedDecision;
      summary.provider =
        this.provider instanceof GeminiSummarizationProvider
          ? 'gemini'
          : 'unknown';
      summary.promptVersion =
        this.provider instanceof GeminiSummarizationProvider
          ? (this.provider as GeminiSummarizationProvider).getPromptVersion()
          : null;
      summary.errorMessage = null;
      await this.summaryRepo.save(summary);
    } catch (err) {
      summary.status = 'failed';
      summary.errorMessage = err instanceof Error ? err.message : String(err);
      await this.summaryRepo.save(summary);
    }
  }
}
