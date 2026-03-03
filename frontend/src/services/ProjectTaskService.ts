import apiClient from './apiClient';

// ============================================
// TYPES/INTERFACES
// ============================================

export interface ProjectLead {
  UserID: number;
  Username: string;
}

export interface Project {
  ProjectID: number;
  ProjectName: string;
  Description: string;
  StartDate: string;
  DueDate: string;
  Status: 'Planned' | 'Active' | 'Completed' | 'Archived';
  ProjectLeadID: number;
  ProjectLeadName?: string; // 🛑 KEY FIELD: Username of project lead
}

export interface Task {
  TaskID: number;
  TaskName: string;
  Description: string;
  DueDate: string;
  Priority: 'High' | 'Medium' | 'Low';
  Status: 'To Do' | 'In Progress' | 'Completed' | 'Blocked';
  ProjectID: number;
  AssignedToID: number;
  Assignee?: string; // Username from JOIN query
}

export interface Milestone {
  MilestoneID: number;
  MilestoneName: string;
  TargetDate: string;
  CompletionDate?: string;
  Description?: string;
  ProjectID: number;
}

// ============================================
// PROJECT CRUD OPERATIONS
// ============================================

/**
 * Fetch all projects (includes ProjectLeadName!)
 */
export const fetchAllProjects = async (): Promise<Project[]> => {
  try {
    const response = await apiClient.get('/projects');
    return response.data;
  } catch (error) {
    console.error('Error fetching projects:', error);
    throw error;
  }
};

/**
 * 🛑 NEW: Fetch all available project leads for dropdown
 */
export const fetchProjectLeads = async (): Promise<ProjectLead[]> => {
  try {
    const response = await apiClient.get('/projects/leads');
    return response.data;
  } catch (error) {
    console.error('Error fetching project leads:', error);
    throw error;
  }
};

/**
 * Fetch single project by ID (includes ProjectLeadName!)
 */
export const fetchProjectById = async (projectId: number): Promise<Project> => {
  try {
    const response = await apiClient.get(`/projects/${projectId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching project by ID:', error);
    throw error;
  }
};

/**
 * Create a new project
 */
export const createProject = async (projectData: {
  ProjectName: string;
  Description: string;
  ProjectLeadID: number; // 🛑 Must be numeric UserID
  StartDate: string;
  DueDate: string;
  Status: string;
}): Promise<Project> => {
  try {
    const response = await apiClient.post('/projects', projectData);
    return response.data;
  } catch (error) {
    console.error('Error creating project:', error);
    throw error;
  }
};

export const updateProject = async (projectId: number, projectData: any) => {
  try {
    const response = await apiClient.put(`/projects/${projectId}`, projectData);
    return response.data;
  } catch (error) {
    console.error('Error updating project:', error);
    throw error;
  }
};

/**
 * Delete a project
 */
export const deleteProject = async (projectId: number): Promise<void> => {
  try {
    await apiClient.delete(`/projects/${projectId}`);
  } catch (error) {
    console.error('Error deleting project:', error);
    throw error;
  }
};

// ============================================
// TASK CRUD OPERATIONS
// ============================================

export const fetchAllTasks = async (): Promise<Task[]> => {
  try {
    const response = await apiClient.get('/tasks');
    return response.data;
  } catch (error) {
    console.error('Error fetching tasks:', error);
    throw error;
  }
};

export const fetchTasksByUser = async (): Promise<Task[]> => {
  try {
    const response = await apiClient.get('/users/me/tasks');
    return response.data;
  } catch (error) {
    console.error('Error fetching tasks for user:', error);
    throw error;
  }
};

export const fetchTasksByProject = async (projectId: number): Promise<Task[]> => {
  try {
    const response = await apiClient.get(`/projects/${projectId}/tasks`);
    return response.data;
  } catch (error) {
    console.error('Error fetching tasks for project:', error);
    throw error;
  }
};

export const createTask = async (taskData: { TaskName: string; Description?: string; DueDate?: string; Priority?: 'High' | 'Medium' | 'Low'; Status: 'To Do' | 'In Progress' | 'Blocked' | 'Completed'; ProjectID: number; AssignedToID?: number }): Promise<Task> => {
  try {
    const response = await apiClient.post(`/projects/${taskData.ProjectID}/tasks`, {
      TaskName: taskData.TaskName,
      Description: taskData.Description || '',
      DueDate: taskData.DueDate || new Date().toISOString().split('T')[0],
      Priority: taskData.Priority || 'Medium',
      Status: taskData.Status,
      AssignedToID: taskData.AssignedToID || 1, // Default to user ID 1 if not provided
    });
    // Backend now returns the full task object with Assignee
    return response.data as Task;
  } catch (error) {
    console.error('Error creating task:', error);
    throw error;
  }
};

export const updateTask = async (
  taskId: number,
  taskData: Partial<Task>
): Promise<Task> => {
  try {
    const response = await apiClient.put(`/tasks/${taskId}`, taskData);
    return response.data;
  } catch (error) {
    console.error('Error updating task:', error);
    throw error;
  }
};

export const deleteTask = async (taskId: number, projectId: number): Promise<void> => {
  try {
    await apiClient.delete(`/projects/${projectId}/tasks/${taskId}`);
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
};

// ============================================
// MILESTONE CRUD OPERATIONS
// ============================================

export const fetchMilestonesByProject = async (projectId: number): Promise<Milestone[]> => {
  try {
    const response = await apiClient.get(`/projects/${projectId}/milestones`);
    return response.data;
  } catch (error) {
    console.error('Error fetching milestones:', error);
    throw error;
  }
};

export const fetchAllMilestones = async (): Promise<Array<Milestone & { ProjectName?: string }>> => {
  try {
    const response = await apiClient.get('/milestones');
    return response.data;
  } catch (error) {
    console.error('Error fetching all milestones:', error);
    throw error;
  }
};

export const createMilestone = async (milestoneData: { MilestoneName: string; TargetDate: string; CompletionDate?: string; ProjectID: number }): Promise<Milestone> => {
  try {
    const response = await apiClient.post(`/projects/${milestoneData.ProjectID}/milestones`, {
      MilestoneName: milestoneData.MilestoneName,
      TargetDate: milestoneData.TargetDate,
      CompletionDate: milestoneData.CompletionDate || null,
    });
    return response.data;
  } catch (error) {
    console.error('Error creating milestone:', error);
    throw error;
  }
};

export const updateMilestone = async (
  milestoneId: number,
  milestoneData: Partial<Milestone>
): Promise<Milestone> => {
  try {
    const response = await apiClient.put(`/milestones/${milestoneId}`, milestoneData);
    return response.data;
  } catch (error) {
    console.error('Error updating milestone:', error);
    throw error;
  }
};

export const deleteMilestone = async (milestoneId: number): Promise<void> => {
  try {
    await apiClient.delete(`/milestones/${milestoneId}`);
  } catch (error) {
    console.error('Error deleting milestone:', error);
    throw error;
  }
};

