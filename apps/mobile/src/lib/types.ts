export type TaskStatus = "OPEN" | "CLAIMED" | "DONE" | "APPROVED";

export type Task = {
  id: number;
  title: string;
  points: number;
  status: TaskStatus;
  doneAt: string | null;
  assignedMember: { id: number; name: string; avatar: string | null } | null;
};

export type MemberRole = "PARENT" | "CHILD";

export type Member = {
  id: number;
  name: string;
  avatar: string | null;
  role: MemberRole;
};