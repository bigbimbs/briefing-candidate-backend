import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Candidate } from '../entities/candidate.entity';

export const WORKSPACE_ID_HEADER = 'x-workspace-id';

/**
 * Assumes request has x-workspace-id header (recruiter's workspace).
 * Ensures the candidate being accessed belongs to that workspace.
 */
@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(
    @InjectRepository(Candidate)
    private readonly candidateRepo: Repository<Candidate>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const workspaceId = request.headers[WORKSPACE_ID_HEADER];
    const candidateId = request.params?.candidateId;

    if (!workspaceId) {
      throw new ForbiddenException('Missing x-workspace-id header');
    }
    if (!candidateId) {
      return true;
    }

    const candidate = await this.candidateRepo.findOne({
      where: { id: candidateId },
      select: ['id', 'workspaceId'],
    });
    if (!candidate) {
      return true; // 404 will be handled by controller/service
    }
    if (candidate.workspaceId !== workspaceId) {
      throw new ForbiddenException('Candidate does not belong to your workspace');
    }
    return true;
  }
}
