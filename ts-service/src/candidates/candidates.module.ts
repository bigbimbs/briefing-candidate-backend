import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Candidate } from '../entities/candidate.entity';
import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { Workspace } from '../entities/workspace.entity';
import { CandidatesController } from './candidates.controller';
import { CandidatesService } from './candidates.service';
import { SummaryGenerationProcessor } from './summary-generation.processor';
import { SummarizationModule } from '../providers/summarization/summarization.module';
import { WorkspaceGuard } from '../auth/workspace.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Workspace, Candidate, CandidateDocument, CandidateSummary]),
    SummarizationModule,
  ],
  controllers: [CandidatesController],
  providers: [CandidatesService, SummaryGenerationProcessor, WorkspaceGuard],
  exports: [CandidatesService],
})
export class CandidatesModule {}
