import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getQueueToken } from '@nestjs/bullmq';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { CandidatesController } from './candidates.controller';
import { CandidatesService } from './candidates.service';
import { Candidate } from '../entities/candidate.entity';
import { CandidateDocument } from '../entities/candidate-document.entity';
import { CandidateSummary } from '../entities/candidate-summary.entity';
import { SUMMARIZATION_PROVIDER } from '../providers/summarization/summarization-provider.interface';
import { FakeSummarizationProvider } from '../providers/summarization/fake-summarization.provider';
import { WorkspaceGuard } from '../auth/workspace.guard';

describe('CandidatesController', () => {
  let controller: CandidatesController;
  let service: CandidatesService;

  const mockCandidateRepo = {
    findOne: jest.fn(),
  };
  const mockDocumentRepo = {
    create: jest.fn(),
    save: jest.fn(),
  };
  const mockSummaryRepo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };
  const mockQueue = {
    add: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CandidatesController],
      providers: [
        CandidatesService,
        { provide: getRepositoryToken(Candidate), useValue: mockCandidateRepo },
        { provide: getRepositoryToken(CandidateDocument), useValue: mockDocumentRepo },
        { provide: getRepositoryToken(CandidateSummary), useValue: mockSummaryRepo },
        { provide: getQueueToken('summary-generation'), useValue: mockQueue },
        { provide: SUMMARIZATION_PROVIDER, useClass: FakeSummarizationProvider },
      ],
    })
      .overrideGuard(WorkspaceGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<CandidatesController>(CandidatesController);
    service = module.get<CandidatesService>(CandidatesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createDocument', () => {
    it('returns 404 when candidate not found', async () => {
      mockCandidateRepo.findOne.mockResolvedValue(null);
      await expect(
        controller.createDocument('missing-id', {
          documentType: 'resume',
          fileName: 'resume.txt',
          storageKey: '/uploads/resume.txt',
          rawText: 'Hello',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('creates document when candidate exists', async () => {
      const candidate = { id: 'c1', workspaceId: 'w1' };
      mockCandidateRepo.findOne.mockResolvedValue(candidate);
      const saved = {
        id: 'd1',
        candidateId: 'c1',
        documentType: 'resume',
        fileName: 'resume.txt',
        storageKey: '/uploads/resume.txt',
        rawText: 'Hello',
      };
      mockDocumentRepo.create.mockReturnValue(saved);
      mockDocumentRepo.save.mockResolvedValue(saved);
      const result = await controller.createDocument('c1', {
        documentType: 'resume',
        fileName: 'resume.txt',
        storageKey: '/uploads/resume.txt',
        rawText: 'Hello',
      });
      expect(result).toEqual(saved);
    });
  });

  describe('requestSummaryGeneration', () => {
    it('returns 404 when candidate not found', async () => {
      mockCandidateRepo.findOne.mockResolvedValue(null);
      await expect(
        controller.requestSummaryGeneration('missing-id'),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns accepted and queues job', async () => {
      mockCandidateRepo.findOne.mockResolvedValue({ id: 'c1' });
      const summary = { id: 's1', candidateId: 'c1', status: 'pending' };
      mockSummaryRepo.create.mockReturnValue(summary);
      mockSummaryRepo.save.mockResolvedValue(summary);
      const result = await controller.requestSummaryGeneration('c1');
      expect(result.status).toBe('pending');
      expect(result.summaryId).toBe('s1');
      expect(mockQueue.add).toHaveBeenCalledWith('generate', {
        summaryId: 's1',
        candidateId: 'c1',
      });
    });
  });

  describe('listSummaries', () => {
    it('returns 404 when candidate not found', async () => {
      mockCandidateRepo.findOne.mockResolvedValue(null);
      await expect(controller.listSummaries('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns list of summaries', async () => {
      mockCandidateRepo.findOne.mockResolvedValue({ id: 'c1' });
      mockSummaryRepo.find.mockResolvedValue([
        {
          id: 's1',
          candidateId: 'c1',
          status: 'completed',
          score: 7,
          strengths: [],
          concerns: [],
          summary: 'Ok',
          recommendedDecision: 'Proceed',
          provider: 'gemini',
          promptVersion: 'v1',
          errorMessage: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);
      const result = await controller.listSummaries('c1');
      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('completed');
    });
  });
});
