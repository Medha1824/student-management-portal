import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { StudentEntity } from './students';
import { TeamEntity } from './teams';

@Entity('team_members')
export class TeamMemberEntity {
  @PrimaryColumn({ type: 'integer' })
  team_id!: number;

  @PrimaryColumn({ type: 'integer' })
  student_id!: number;

  @ManyToOne(() => TeamEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'team_id' })
  team?: TeamEntity;

  @ManyToOne(() => StudentEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student?: StudentEntity;
}
