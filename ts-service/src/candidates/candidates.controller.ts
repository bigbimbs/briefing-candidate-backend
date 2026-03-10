import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  NotFoundException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CandidatesService } from './candidates.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { WorkspaceGuard } from '../auth/workspace.guard';
import { SummaryResponseDto } from './dto/summary-response.dto';

@Controller('candidates')
@UseGuards(WorkspaceGuard)
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  @Post(':candidateId/documents')
  async createDocument(
    @Param('candidateId') candidateId: string,
    @Body() dto: CreateDocumentDto,
  ) {
    const doc = await this.candidatesService.createDocument(candidateId, {
      ...dto,
      rawText: dto.rawText ?? '',
    });
    if (!doc) {
      throw new NotFoundException('Candidate not found');
    }
    return doc;
  }

  @Post(':candidateId/summaries/generate')
  @HttpCode(HttpStatus.ACCEPTED)
  async requestSummaryGeneration(@Param('candidateId') candidateId: string) {
    const summary = await this.candidatesService.requestSummaryGeneration(
      candidateId,
    );
    if (!summary) {
      throw new NotFoundException('Candidate not found');
    }
    return {
      message: 'Summary generation queued',
      summaryId: summary.id,
      status: summary.status,
    };
  }

  @Get(':candidateId/summaries')
  async listSummaries(
    @Param('candidateId') candidateId: string,
  ): Promise<SummaryResponseDto[]> {
    const list = await this.candidatesService.listSummaries(candidateId);
    if (list === null) {
      throw new NotFoundException('Candidate not found');
    }
    return list;
  }

  @Get(':candidateId/summaries/:summaryId')
  async getSummary(
    @Param('candidateId') candidateId: string,
    @Param('summaryId') summaryId: string,
  ): Promise<SummaryResponseDto> {
    const summary = await this.candidatesService.getSummary(
      candidateId,
      summaryId,
    );
    if (!summary) {
      throw new NotFoundException('Summary not found');
    }
    return summary;
  }
}
