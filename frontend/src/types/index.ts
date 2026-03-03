// src/types.ts

export type UserRole = 'Admin' | 'ProjectLead' | 'Member';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'To Do' | 'In Progress' | 'Completed' | 'Blocked';
export type ProjectStatus = 'Planned' | 'Active' | 'Completed' | 'On Hold';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  leadId: string;
  startDate: string;
  dueDate: string;
}

export interface Task {
  id: string;
  projectId: string;
  name: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedToId: string;
  dueDate: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  targetDate: string;
  completionDate: string | null;
}

export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  timestamp: string;
}

export interface FileAttachment {
  id: string;
  taskId: string;
  fileName: string;
  filePath: string;
  uploadDate: string;
  userId: string;
}