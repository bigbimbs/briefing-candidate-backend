import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { Candidate } from '../entities/candidate.entity';
import { SUMMARIZATION_PROVIDER, SummarizationProvider } from '../providers/summarization/summarization-provider.interface';
import { SummaryResponseDto } from './dto/summary-response.dto';

export interface CreateDocumentData {
  documentType: string;
  fileName: string;
  storageKey: string;
  rawText: string;
}

@Injectable()
export class CandidatesService {
  constructor(
    @InjectRepository(Candidate)
    private readonly candidateRepo: Repository<Candidate>,
    @InjectRepository(CandidateDocument)
    private readonly documentRepo: Repository<CandidateDocument>,
    @InjectRepository(CandidateSummary)
    private readonly summaryRepo: Repository<CandidateSummary>,
    @InjectQueue('summary-generation')
    private readonly summaryQueue: Queue,
    @Inject(SUMMARIZATION_PROVIDER)
    private readonly summarizationProvider: SummarizationProvider,
  ) {}

  async createDocument(
    candidateId: string,
    data: CreateDocumentData,
  ): Promise<CandidateDocument | null> {
    const candidate = await this.candidateRepo.findOne({
      where: { id: candidateId },
    });
    if (!candidate) return null;
    const doc = this.documentRepo.create({
      candidateId,
      documentType: data.documentType,
      fileName: data.fileName,
      storageKey: data.storageKey,
      rawText: data.rawText,
    });
    return this.documentRepo.save(doc);
  }

  async requestSummaryGeneration(
    candidateId: string,
  ): Promise<CandidateSummary | null> {
    const candidate = await this.candidateRepo.findOne({
      where: { id: candidateId },
    });
    if (!candidate) return null;
    const summary = this.summaryRepo.create({
      candidateId,
      status: 'pending',
    });
    const saved = await this.summaryRepo.save(summary);
    await this.summaryQueue.add('generate', { summaryId: saved.id, candidateId });
    return saved;
  }

  async listSummaries(candidateId: string): Promise<SummaryResponseDto[] | null> {
    const candidate = await this.candidateRepo.findOne({
      where: { id: candidateId },
    });
    if (!candidate) return null;
    const list = await this.summaryRepo.find({
      where: { candidateId },
      order: { createdAt: 'DESC' },
    });
    return list.map(toSummaryDto);
  }

  async getSummary(
    candidateId: string,
    summaryId: string,
  ): Promise<SummaryResponseDto | null> {
    const summary = await this.summaryRepo.findOne({
      where: { id: summaryId, candidateId },
    });
    if (!summary) return null;
    return toSummaryDto(summary);
  }

  getSummarizationProvider(): SummarizationProvider {
    return this.summarizationProvider;
  }
}

function toSummaryDto(s: CandidateSummary): SummaryResponseDto {
  return {
    id: s.id,
    candidateId: s.candidateId,
    status: s.status,
    score: s.score,
    strengths: s.strengths,
    concerns: s.concerns,
    summary: s.summary,
    recommendedDecision: s.recommendedDecision,
    provider: s.provider,
    promptVersion: s.promptVersion,
    errorMessage: s.errorMessage,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}
