// src/contexts/DataContext.tsx

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Project, Task, Milestone, Comment, FileAttachment, User } from '@/types';
import { apiClient } from '@/services/apiClient'; // Import our new API client

// --- 🛑 MOCK DATA FALLBACK (TEMPORARY) ---
// Note: User IDs match your DB/MOCK_USERS for ProjectLead selection to work.
const MOCK_PROJECT_ID = 'proj-1';
const MOCK_USER_ID_ADMIN = '1002';
  
const MOCK_USERS: User[] = [
  { id: MOCK_USER_ID_ADMIN, username: 'new.user', email: 'new.user@example.com', role: 'Admin' }, // Matches your DB IDs
  { id: '1004', username: 'Manasi13', email: 'manasi@gmail.com', role: 'Member' },
  { id: '1005', username: 'Sharwari15', email: 'sharwari15@gmail.com', role: 'Member' },
  { id: '1', username: 'Fallback Admin', email: 'admin@mock.com', role: 'Admin' },
];

const MOCK_PROJECTS: Project[] = [
  {
    id: MOCK_PROJECT_ID,
    name: 'Initial Mock Project (CMS Integration)',
    description: 'Develop and integrate a headless CMS solution for the marketing website.',
    leadId: MOCK_USER_ID_ADMIN, // Assigned to 'new.user'
    startDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0], // 30 days from now
    status: 'Active',
  },
];

const MOCK_TASKS: Task[] = [
    {
        id: 'task-1',
        projectId: MOCK_PROJECT_ID,
        name: 'Set up Next.js Project Shell',
        description: 'Initialize the frontend repository with necessary configuration files.',
        assignedToId: MOCK_USER_ID_ADMIN,
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0], // Yesterday
        priority: 'High',
        status: 'Completed',
    },
    {
        id: 'task-2',
        projectId: MOCK_PROJECT_ID,
        name: 'Design Database Schema for CMS',
        description: 'Finalize the project schema including user roles and content types.',
        assignedToId: '1004',
        dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0], // 5 days from now
        priority: 'Medium',
        status: 'In Progress',
    },
];

const MOCK_MILESTONES: Milestone[] = [
    {
        id: 'mile-1',
        projectId: MOCK_PROJECT_ID,
        name: 'Content Model Freeze',
        targetDate: new Date(Date.now() + 86400000 * 10).toISOString().split('T')[0],
        completionDate: null,
    }
];

// ------------------------------------------

interface DataContextType {
  users: User[];
  projects: Project[];
  tasks: Task[];
  milestones: Milestone[];
  comments: Comment[];
  attachments: FileAttachment[];
  isLoading: boolean;
  updateUser: (id: string, updates: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  addProject: (project: Omit<Project, 'id'>) => Promise<void>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  addTask: (task: Omit<Task, 'id'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addMilestone: (milestone: Omit<Milestone, 'id'>) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;
  addComment: (comment: Omit<Comment, 'id' | 'timestamp'>) => Promise<void>;
  addAttachment: (attachment: Omit<FileAttachment, 'id' | 'uploadDate'>) => Promise<void>;
  deleteAttachment: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  // Initialize state with empty arrays
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // This effect runs once on load to fetch all data from the backend
    const fetchAllData = async () => {
      try {
        setIsLoading(true);

        const usersRes = await apiClient.get('/users').catch(() => ({ data: MOCK_USERS }));
        const projectsRes = await apiClient.get('/projects').catch(() => ({ data: MOCK_PROJECTS }));
        const tasksRes = await apiClient.get('/users/me/tasks').catch(() => ({ data: MOCK_TASKS }));
        const milestonesRes = await apiClient.get('/milestones').catch(() => ({ data: MOCK_MILESTONES }));

        setUsers(usersRes.data || MOCK_USERS);
        setProjects(projectsRes.data || MOCK_PROJECTS);
        setTasks(tasksRes.data || MOCK_TASKS);
        setMilestones(milestonesRes.data || MOCK_MILESTONES);
        setComments([]);
        setAttachments([]);      } catch (error) {
        console.error("Failed to fetch initial data from API, falling back to mock data.", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllData();
  }, []); 

  // --- CRUD FUNCTIONS ---

  // ... (updateUser and deleteUser functions remain unchanged and are correct) ...
  const updateUser = async (id: string, updates: Partial<User>) => {
    try {
        await apiClient.put(`/users/${id}`, updates);
        setUsers(prevUsers => 
            prevUsers.map(user => 
                user.id === id ? { ...user, ...updates } : user
            ) as User[]
        );
    } catch (error) {
        console.error("Failed to update user", error);
        throw error;
    }
  };

  const deleteUser = async (id: string) => {
    try {
        await apiClient.delete(`/users/${id}`);
        setUsers(prevUsers => prevUsers.filter(user => user.id !== id) as User[]);
    } catch (error) {
        console.error("Failed to delete user", error);
        throw error;
    }
  };


  const addProject = async (project: Omit<Project, 'id'>) => {
    try {
      const response = await apiClient.post('/projects', project);
      const newProject = response.data;
      setProjects(prev => [...prev, newProject]);
    } catch (error) {
      console.error("Failed to add project. Simulating creation with mock data.", error);
        // 🛑 FALLBACK FOR CREATION: Implement temporary mock creation
        const mockNewProject: Project = {
          id: 'mock-proj-' + Date.now().toString(), // Ensure a unique ID
          ...project,
          status: project.status || 'Planned', // Ensure status exists
        };
        setProjects(prev => [...prev, mockNewProject]);
      // Do NOT re-throw the error if using a temporary mock fallback
    }
  };

  const updateProject = async (id: string, updates: Partial<Project>) => {
    try {
      const response = await apiClient.put(`/projects/${id}`, updates);
      const updatedProject = response.data; 
      setProjects(prev => prev.map(p => p.id === id ? updatedProject : p));
    } catch (error) {
      console.error("Failed to update project", error);
      // FALLBACK UPDATE: Update local state even if API fails
      setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates } as Project : p));
    }
  };

  // 🛑 REMOVED: Deleted the faulty 'fetchProjects' function.
  // The useEffect hook handles the initial fetch logic.


  const deleteProject = async (id: string) => {
    try {
      await apiClient.delete(`/projects/${id}`);
      setProjects(prev => prev.filter(p => p.id !== id));
      setTasks(prev => prev.filter(t => t.projectId !== id));
    } catch (error) {
      console.error("Failed to delete project. Deleting from local state.", error);
      // FALLBACK DELETE: Delete from local state even if API fails
      setProjects(prev => prev.filter(p => p.id !== id));
      setTasks(prev => prev.filter(t => t.projectId !== id));
    }
  };
  
  // ... (addTask, updateTask, deleteTask, addMilestone, deleteMilestone, 
  //      addComment, addAttachment, deleteAttachment functions remain unchanged and are correct) ...
  
  const addTask = async (task: Omit<Task, 'id'>) => {
    try {
      const response = await apiClient.post(`/tasks`, task); 
      const newTask = response.data;
      setTasks(prev => [...prev, newTask]);
    } catch (error) {
      console.error("Failed to add task. Simulating mock creation.", error);
      const mockNewTask: Task = {
        id: 'mock-task-' + Date.now().toString(),
        ...task
      };
      setTasks(prev => [...prev, mockNewTask]);
    }
  };

  const updateTask = async (id: string, updates: Partial<Task>) => {
    try {
      const response = await apiClient.put(`/tasks/${id}`, updates);
      const updatedTask = response.data;
      setTasks(prev => prev.map(t => t.id === id ? updatedTask : t));
    } catch (error) {
      console.error("Failed to update task. Updating local state.", error);
      setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } as Task : t));
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await apiClient.delete(`/tasks/${id}`);
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (error) {
      console.error("Failed to delete task. Deleting from local state.", error);
      setTasks(prev => prev.filter(t => t.id !== id));
    }
  };

  const addMilestone = async (milestone: Omit<Milestone, 'id'>) => {
    try {
      const response = await apiClient.post(`/milestones`, milestone); 
      const newMilestone = response.data;
      setMilestones(prev => [...prev, newMilestone]);
    } catch (error) {
      console.error("Failed to add milestone. Simulating mock creation.", error);
      const mockNewMilestone: Milestone = {
        id: 'mock-mile-' + Date.now().toString(),
        ...milestone,
        completionDate: milestone.completionDate || null,
      };
      setMilestones(prev => [...prev, mockNewMilestone]);
    }
  };

  const deleteMilestone = async (id: string) => {
    try {
      await apiClient.delete(`/milestones/${id}`);
      setMilestones(prev => prev.filter(m => m.id !== id));
    } catch (error) {
      console.error("Failed to delete milestone. Deleting from local state.", error);
      setMilestones(prev => prev.filter(m => m.id !== id));
    }
  };
  
  const addComment = async (comment: Omit<Comment, 'id' | 'timestamp'>) => {
    try {
      const response = await apiClient.post(`/comments`, comment); 
      const newComment = response.data;
      setComments(prev => [...prev, newComment]);
    } catch (error) {
      console.error("Failed to add comment. Simulating mock creation.", error);
      const mockNewComment: Comment = {
        id: 'mock-comment-' + Date.now().toString(),
        timestamp: new Date().toISOString(),
        ...comment,
      };
      setComments(prev => [...prev, mockNewComment]);
    }
  };

  const addAttachment = async (attachment: Omit<FileAttachment, 'id' | 'uploadDate'>) => {
    // This is a placeholder as file upload needs a different signature (FormData)
    console.warn("addAttachment needs to be implemented with FormData for actual file uploads.");
    // For local state demonstration:
    const mockAttachment = { 
        ...attachment, 
        id: 'mock-' + Date.now(), 
        uploadDate: new Date().toISOString() 
    };
    setAttachments(prev => [...prev, mockAttachment as FileAttachment]);
  };

  const deleteAttachment = async (id: string) => {
    try {
      await apiClient.delete(`/attachments/${id}`);
      setAttachments(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      console.error("Failed to delete attachment. Deleting from local state.", error);
      setAttachments(prev => prev.filter(a => a.id !== id));
    }
  };


  // Memoize the context value for performance
  const contextValue = useMemo(() => ({
    users,
    projects,
    tasks,
    milestones,
    comments,
    attachments,
    isLoading,
    updateUser,
    deleteUser,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    addMilestone,
    deleteMilestone,
    addComment,
    addAttachment,
    deleteAttachment,
  }), [users, projects, tasks, milestones, comments, attachments, isLoading]);

  // Show a loading spinner while data is fetched
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen text-xl text-primary">
        Loading application data...
      </div>
    ); 
  }

  return (
    <DataContext.Provider value={contextValue}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
}