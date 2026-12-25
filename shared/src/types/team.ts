export interface Team {
  id: number;
  semester_id: number;
  section_id: number;
  name: string;
  repo_url: string | null;
}

export interface TeamMember {
  team_id: number;
  student_id: number;
}
