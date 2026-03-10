import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Workspace } from '../entities/workspace.entity';
import { Candidate } from '../entities/candidate.entity';
import { SetupController } from './setup.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Workspace, Candidate])],
  controllers: [SetupController],
})
export class SetupModule {}
