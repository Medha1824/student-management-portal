import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTeams1798044133009 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "teams" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "semester_id" integer NOT NULL,
        "section_id" integer NOT NULL,
        "name" text NOT NULL,
        "repo_url" text,
        FOREIGN KEY ("semester_id") REFERENCES "semesters" ("id"),
        FOREIGN KEY ("section_id") REFERENCES "sections" ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "team_members" (
        "team_id" integer NOT NULL,
        "student_id" integer NOT NULL,
        PRIMARY KEY ("team_id", "student_id"),
        FOREIGN KEY ("team_id") REFERENCES "teams" ("id") ON DELETE CASCADE,
        FOREIGN KEY ("student_id") REFERENCES "students" ("id") ON DELETE CASCADE
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "team_members"`);
    await queryRunner.query(`DROP TABLE "teams"`);
  }
}
