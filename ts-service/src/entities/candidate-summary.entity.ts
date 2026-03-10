import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Candidate } from './candidate.entity';

export type SummaryStatus = 'pending' | 'completed' | 'failed';

@Entity('candidate_summaries')
export class CandidateSummary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'candidate_id' })
  candidateId: string;

  @ManyToOne(() => Candidate, (c) => c.summaries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidate_id' })
  candidate: Candidate;

  @Column({ default: 'pending' })
  status: SummaryStatus;

  @Column({ type: 'int', nullable: true })
  score: number | null;

  @Column({ type: 'jsonb', nullable: true })
  strengths: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  concerns: string[] | null;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ name: 'recommended_decision', nullable: true })
  recommendedDecision: string | null;

  @Column({ nullable: true })
  provider: string | null;

  @Column({ name: 'prompt_version', nullable: true })
  promptVersion: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
