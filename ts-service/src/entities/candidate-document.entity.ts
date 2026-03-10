import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Candidate } from './candidate.entity';

@Entity('candidate_documents')
export class CandidateDocument {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'candidate_id' })
  candidateId: string;

  @ManyToOne(() => Candidate, (c) => c.documents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidate_id' })
  candidate: Candidate;

  @Column({ name: 'document_type' })
  documentType: string;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'storage_key' })
  storageKey: string;

  @Column({ name: 'raw_text', type: 'text' })
  rawText: string;

  @CreateDateColumn({ name: 'uploaded_at' })
  uploadedAt: Date;
}
