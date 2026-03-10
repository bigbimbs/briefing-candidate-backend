import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { CandidateDocument } from './candidate-document.entity';
import { CandidateSummary } from './candidate-summary.entity';
import { Workspace } from './workspace.entity';

@Entity('candidates')
export class Candidate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'workspace_id' })
  workspaceId: string;

  @ManyToOne(() => Workspace, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workspace_id' })
  workspace: Workspace;

  @OneToMany(() => CandidateDocument, (d) => d.candidate)
  documents: CandidateDocument[];

  @OneToMany(() => CandidateSummary, (s) => s.candidate)
  summaries: CandidateSummary[];
}
