import type { DataSource } from 'typeorm';

// Enforces one team per student per semester in a single atomic statement.
export async function addTeamMember(db: DataSource, teamId: number, studentId: number): Promise<boolean> {
  const rows: { team_id: number }[] = await db.query(
    `
      INSERT INTO "team_members" ("team_id", "student_id")
      SELECT t."id", ?
      FROM "teams" t
      WHERE t."id" = ?
        AND NOT EXISTS (
          SELECT 1
          FROM "team_members" tm
          JOIN "teams" existing ON existing."id" = tm."team_id"
          WHERE tm."student_id" = ?
            AND existing."semester_id" = t."semester_id"
        )
      RETURNING "team_id"
    `,
    [studentId, teamId, studentId],
  );

  return rows.length > 0;
}
