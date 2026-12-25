import { afterEach, beforeEach, expect, it } from 'vitest';
import type { DataSource } from 'typeorm';
import { createDb } from '../../backend/src/db';
import { AddTeams1798173600000 } from '../../backend/src/migrations/1798173600000-AddTeams';
import {
  SectionEntity,
  SemesterEntity,
  StudentEntity,
  TeamEntity,
  TeamMemberEntity,
} from '../../backend/src/schemas';
import { addTeamMember } from '../../backend/src/util/teams';

let db: DataSource;

beforeEach(async () => {
  db = await createDb(':memory:');
});

afterEach(async () => {
  await db.destroy();
});

async function seedFixture() {
  const sem1 = await db.getRepository(SemesterEntity).findOneByOrFail({ is_active: true });
  const sec1 = await db.getRepository(SectionEntity).findOneByOrFail({ semester_id: sem1.id });
  const sem2 = await db.getRepository(SemesterEntity).save({
    term: sem1.term === 'Fall' ? 'Spring' : 'Fall',
    year: sem1.year + 1,
  });
  const sec2 = await db.getRepository(SectionEntity).save({ semester_id: sem2.id, name: 'A1' });
  const student = await db.getRepository(StudentEntity).save({
    roll_number: '0001',
    name: 'Test Student',
    section: 'A1',
  });
  const teamA = await db.getRepository(TeamEntity).save({
    semester_id: sem1.id,
    section_id: sec1.id,
    name: 'Team A',
  });
  const teamB = await db.getRepository(TeamEntity).save({
    semester_id: sem1.id,
    section_id: sec1.id,
    name: 'Team B',
  });
  const teamNextSem = await db.getRepository(TeamEntity).save({
    semester_id: sem2.id,
    section_id: sec2.id,
    name: 'Team C',
  });

  return { student, teamA, teamB, teamNextSem };
}

it('adds a student once and refuses adding them twice to the same team', async () => {
  const { student, teamA } = await seedFixture();

  expect(await addTeamMember(db, teamA.id, student.id)).toBe(true);
  expect(await addTeamMember(db, teamA.id, student.id)).toBe(false);
  expect(await db.getRepository(TeamMemberEntity).count()).toBe(1);
});

it('refuses adding a student to a second team in the same semester', async () => {
  const { student, teamA, teamB } = await seedFixture();

  expect(await addTeamMember(db, teamA.id, student.id)).toBe(true);
  expect(await addTeamMember(db, teamB.id, student.id)).toBe(false);
  expect(await db.getRepository(TeamMemberEntity).count()).toBe(1);
});

it('allows a student to join a team in another semester', async () => {
  const { student, teamA, teamNextSem } = await seedFixture();

  expect(await addTeamMember(db, teamA.id, student.id)).toBe(true);
  expect(await addTeamMember(db, teamNextSem.id, student.id)).toBe(true);
  expect(await db.getRepository(TeamMemberEntity).count()).toBe(2);
});

it('cascades membership rows when a team or student is deleted', async () => {
  const { student, teamA, teamNextSem } = await seedFixture();
  await addTeamMember(db, teamA.id, student.id);
  await addTeamMember(db, teamNextSem.id, student.id);

  await db.getRepository(TeamEntity).delete(teamA.id);
  expect(await db.getRepository(TeamMemberEntity).count()).toBe(1);

  await db.getRepository(StudentEntity).delete(student.id);
  expect(await db.getRepository(TeamMemberEntity).count()).toBe(0);
});

it('reverts and reapplies AddTeams migration cleanly', async () => {
  const migration = new AddTeams1798173600000();
  const runner = db.createQueryRunner();
  try {
    await migration.down(runner);
    expect(await runner.hasTable('team_members')).toBe(false);
    expect(await runner.hasTable('teams')).toBe(false);

    await migration.up(runner);
    expect(await runner.hasTable('teams')).toBe(true);
    expect(await runner.hasTable('team_members')).toBe(true);
  } finally {
    await runner.release();
  }
});
