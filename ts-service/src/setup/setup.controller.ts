import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Workspace } from '../entities/workspace.entity';
import { Candidate } from '../entities/candidate.entity';

/**
 * Minimal setup endpoints for local testing.
 * Creates workspaces and candidates so document/summary flows can be exercised.
 */
@Controller('setup')
export class SetupController {
  constructor(
    @InjectRepository(Workspace)
    private readonly workspaceRepo: Repository<Workspace>,
    @InjectRepository(Candidate)
    private readonly candidateRepo: Repository<Candidate>,
  ) {}

  @Post('workspaces')
  async createWorkspace(@Body() body: { name?: string }) {
    const workspace = this.workspaceRepo.create({
      name: body?.name ?? 'Default Workspace',
    });
    return this.workspaceRepo.save(workspace);
  }

  @Post('workspaces/:workspaceId/candidates')
  async createCandidate(@Param('workspaceId') workspaceId: string) {
    const candidate = this.candidateRepo.create({ workspaceId });
    return this.candidateRepo.save(candidate);
  }

  @Get('workspaces')
  async listWorkspaces() {
    return this.workspaceRepo.find({ order: { id: 'ASC' } });
  }
}
