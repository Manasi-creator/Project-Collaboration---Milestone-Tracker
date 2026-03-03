import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from "react-router-dom";
import { fetchProjectById, fetchTasksByProject, createTask, deleteTask, createMilestone, fetchMilestonesByProject } from '../services/ProjectTaskService';
import type { Project, Task, Milestone } from '../services/ProjectTaskService';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import '../styles/ProjectDetail.css';
import ProjectTeamManager from '@/components/ProjectTeamManager';
import ProjectChat from '@/components/ProjectChat';
import ServerTaskAttachments from '@/components/ServerTaskAttachments';
import { Sidebar } from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const ProjectDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'tasks' | 'milestones'>('tasks');
  const [attachmentsTaskId, setAttachmentsTaskId] = useState<number | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTask, setNewTask] = useState({ 
    TaskName: '', 
    Description: '', 
    DueDate: '',
    Priority: 'Medium' as 'High' | 'Medium' | 'Low',
    Status: 'To Do' as Task["Status"] 
  });
  const [statusAutoSet, setStatusAutoSet] = useState(false);
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [newMilestone, setNewMilestone] = useState({ MilestoneName: '', TargetDate: '', CompletionDate: '' });

  const kanbanStatuses: Task["Status"][] = ["To Do", "In Progress", "Blocked", "Completed"];

  const getMilestoneStatusColor = (milestone: Milestone) => {
    if (milestone.CompletionDate) {
      return 'bg-green-500';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(milestone.TargetDate);
    targetDate.setHours(0, 0, 0, 0);
    
    if (targetDate < today) {
      return 'bg-destructive';
    }
    return 'bg-primary';
  };

  const getMilestoneStatusText = (milestone: Milestone) => {
    if (milestone.CompletionDate) {
      return 'Completed';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(milestone.TargetDate);
    targetDate.setHours(0, 0, 0, 0);
    
    if (targetDate < today) {
      return 'Overdue';
    }
    return 'On Track';
  };

  useEffect(() => {
    if (id) {
      loadProjectData();
    }
  }, [id]);

  const loadProjectData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Load project
      const projectData = await fetchProjectById(parseInt(id));
      setProject(projectData);
      
      // Load tasks
      try {
        const tasksData = await fetchTasksByProject(parseInt(id));
        setTasks(tasksData || []);
      } catch (taskError) {
        console.log('No tasks found or error loading tasks:', taskError);
        setTasks([]);
      }
      
      // Load milestones
      try {
        const milestonesData = await fetchMilestonesByProject(parseInt(id));
        setMilestones(milestonesData || []);
      } catch (milestoneError) {
        console.log('No milestones found or error loading milestones:', milestoneError);
        setMilestones([]);
      }
      
    } catch (err: any) {
      console.error('Failed to load project:', err);
      const msg = err?.response?.status === 403 ? 'You are not a member of this project.' : 'Failed to load project details.';
      setError(msg);
      toast({
        title: 'Error',
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to determine status based on due date
  const getStatusFromDueDate = (dueDate: string): Task["Status"] => {
    if (!dueDate) return 'To Do';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    
    const daysDiff = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDiff < 0) {
      // Past due date
      return 'Blocked';
    } else if (daysDiff === 0) {
      // Due today
      return 'In Progress';
    } else if (daysDiff <= 3) {
      // Due within 3 days
      return 'In Progress';
    } else {
      // Future date
      return 'To Do';
    }
  };

  // Handle due date change and auto-set status
  const handleDueDateChange = (dueDate: string) => {
    const autoStatus = getStatusFromDueDate(dueDate);
    setNewTask(v => ({ ...v, DueDate: dueDate, Status: autoStatus }));
    setStatusAutoSet(true);
  };

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.TaskName || !project) return;
    
    try {
      const createdTask = await createTask({
        TaskName: newTask.TaskName,
        Description: newTask.Description || '',
        DueDate: newTask.DueDate || new Date().toISOString().split('T')[0],
        Priority: newTask.Priority,
        Status: newTask.Status,
        ProjectID: project.ProjectID,
        AssignedToID: user ? parseInt(user.id) : 1,
      });
      
      setTasks([...tasks, createdTask]);
      setShowAddTask(false);
      setNewTask({ 
        TaskName: '', 
        Description: '', 
        DueDate: '',
        Priority: 'Medium',
        Status: 'To Do' 
      });
      setStatusAutoSet(false);
      
      toast({
        title: 'Success',
        description: 'Task added successfully!',
      });
    } catch (error: any) {
      console.error('Failed to create task:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to add task. Please try again.',
        variant: 'destructive',
      });
    }
  }

  async function handleDeleteTask(taskId: number) {
    if (!project) return;
    
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
      await deleteTask(taskId, project.ProjectID);
      setTasks(tasks.filter(t => t.TaskID !== taskId));
      
      toast({
        title: 'Success',
        description: 'Task deleted successfully!',
      });
    } catch (error: any) {
      console.error('Failed to delete task:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to delete task. Please try again.',
        variant: 'destructive',
      });
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!newMilestone.MilestoneName || !newMilestone.TargetDate) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields.',
        variant: 'destructive',
      });
      return;
    }

    if (!project) {
      toast({
        title: 'Error',
        description: 'Project not loaded.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const milestoneData = {
        MilestoneName: newMilestone.MilestoneName.trim(),
        TargetDate: newMilestone.TargetDate,
        CompletionDate: newMilestone.CompletionDate || undefined,
        ProjectID: project.ProjectID,
      };
      const createdMilestone = await createMilestone(milestoneData);
      setMilestones([...milestones, createdMilestone]);
      setShowAddMilestone(false);
      setNewMilestone({ MilestoneName: '', TargetDate: '', CompletionDate: '' });
      toast({
        title: 'Success',
        description: 'Milestone added successfully!',
      });
    } catch (error: any) {
      console.error('Failed to create milestone:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to add milestone. Please try again.',
        variant: 'destructive',
      });
    }
  }

  // Helper function to get priority dot color
  const getPriorityDot = (task: Task) => {
    if (task.Priority === 'High') return 'red';
    if (task.Priority === 'Medium') return 'orange';
    return 'green';
  };

  if (loading) {
    return (
      <div className="flex min-h-screen">
        {user && <Sidebar />}
        <div className={user ? 'flex-1 ml-64 flex flex-col' : 'flex-1 flex flex-col'}>
          <main className="flex-1 p-8">
            <div className="loading-spinner">Loading project...</div>
          </main>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen">
        {user && <Sidebar />}
        <div className={user ? 'flex-1 ml-64 flex flex-col' : 'flex-1 flex flex-col'}>
          <main className="flex-1 p-8">
            <div className="project-detail-wrapper">
              <div className="error-container">
                <p>{error || 'Project not found'}</p>
                <button onClick={() => navigate('/projects')} className="btn-back">
                  ← Back to Projects
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const isLead = !!(user && project && parseInt(user.id) === project.ProjectLeadID);

  const content = (
    <div className="project-detail-wrapper">
      {/* Back Button */}
      <button className="btn-back-to-projects" onClick={() => navigate('/projects')}>
        ← Back to Projects
      </button>

      {/* Project Header */}
      <div className="project-detail-header">
        <div className="project-header-content">
          <div className="project-header-top">
            <div className="project-header-left">
          <h1 className="project-detail-title">{project.ProjectName}</h1>
          <p className="project-detail-description">{project.Description}</p>
          <div className="project-header-info">
                <span className="info-text">Lead: {project.ProjectLeadName || 'Unassigned'} Due: {new Date(project.DueDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</span>
              </div>
            </div>
            <div className="project-header-right">
              <span className={`status-badge status-badge-active`}>{project.Status}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs and Add Task Button */}
      <div className="detail-tabs-wrapper">
      <div className="detail-tabs">
        <button className={`tab-button ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>Tasks</button>
        <button className={`tab-button ${activeTab === 'milestones' ? 'active' : ''}`} onClick={() => setActiveTab('milestones')}>Milestones</button>
        </div>
        {activeTab === 'tasks' && user && (
          <button className="btn-add-task-main" onClick={() => {
            setShowAddTask(true);
            setStatusAutoSet(false);
            setNewTask({ 
              TaskName: '', 
              Description: '', 
              DueDate: '',
              Priority: 'Medium' as 'High' | 'Medium' | 'Low',
              Status: 'To Do' as Task["Status"] 
            });
          }}>+ Add Task</button>
        )}
      </div>

      {/* Team management (lead only) */}
      <div className="px-4 py-3">
        {project && <ProjectTeamManager projectId={project.ProjectID} isLead={isLead} />}
      </div>

      {activeTab === 'tasks' && (
        <div className="tasks-section">
          {/* Kanban Board */}
          <div className="kanban-board">
            {kanbanStatuses.map(status => (
              <div key={status} className="kanban-column">
                <div className="column-header">
                  <h3 className="column-title">{status}</h3>
                  <span className="column-count">{tasks.filter(t => t.Status === status).length}</span>
                </div>
                <div className="tasks-container">
                  {tasks.filter(t => t.Status === status).length === 0 ? (
                    <div className="no-tasks-message">No tasks</div>
                  ) : (
                    tasks.filter(t => t.Status === status).map(task => (
                      <div className="task-card" key={task.TaskID}>
                        <div className="task-card-content">
                          <div className="task-card-main">
                          <h4 className="task-name">{task.TaskName}</h4>
                            <div className="task-card-footer">
                              <span className="task-assignee">{task.Assignee || 'Unassigned'}</span>
                              <div className="task-card-actions">
                                <span className={`priority-dot priority-dot-${getPriorityDot(task)}`}></span>
                                <button className="btn-task-delete" title="Delete task" onClick={() => handleDeleteTask(task.TaskID)}>🗑️</button>
                                <button className="btn-task-attachments" title="Attachments" onClick={() => setAttachmentsTaskId(task.TaskID)}>📎</button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
          {attachmentsTaskId !== null && project && user && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div className="modal-header">
                  <h2>Task Attachments</h2>
                  <button className="close-btn" onClick={() => setAttachmentsTaskId(null)}>×</button>
                </div>
                <div className="p-2">
                  <ServerTaskAttachments
                    projectId={project.ProjectID}
                    taskId={attachmentsTaskId}
                    currentUserId={parseInt(user.id)}
                  />
                </div>
              </div>
            </div>
          )}
          {/* Add Task Modal */}
          {showAddTask && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div className="modal-header">
                  <h2>Add Task</h2>
                  <button className="close-btn" onClick={() => {
                    setShowAddTask(false);
                    setStatusAutoSet(false);
                    setNewTask({ 
                      TaskName: '', 
                      Description: '', 
                      DueDate: '',
                      Priority: 'Medium',
                      Status: 'To Do' 
                    });
                  }}>×</button>
                </div>
                <form onSubmit={handleAddTask} className="edit-project-form">
                  <div className="form-group">
                    <label htmlFor="taskName" className="form-label">Task Name *</label>
                    <input
                      id="taskName"
                      type="text"
                      value={newTask.TaskName}
                      autoFocus
                      onChange={e => setNewTask(v => ({ ...v, TaskName: e.target.value }))}
                      className="form-input"
                      placeholder="Enter task name"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="taskDescription" className="form-label">Description</label>
                    <textarea
                      id="taskDescription"
                      value={newTask.Description}
                      onChange={e => setNewTask(v => ({ ...v, Description: e.target.value }))}
                      className="form-textarea"
                      placeholder="Enter task description"
                      rows={4}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="taskDueDate" className="form-label">Due Date</label>
                    <input
                      id="taskDueDate"
                      type="date"
                      value={newTask.DueDate}
                      onChange={e => handleDueDateChange(e.target.value)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="taskPriority" className="form-label">Priority</label>
                    <select 
                      id="taskPriority"
                      value={newTask.Priority} 
                      onChange={e => setNewTask(v => ({ ...v, Priority: e.target.value as 'High' | 'Medium' | 'Low' }))}
                      className="form-input"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="taskStatus" className="form-label">Status</label>
                    <select 
                      id="taskStatus"
                      value={newTask.Status} 
                      onChange={e => setNewTask(v => ({ ...v, Status: e.target.value as Task["Status"] }))}
                      disabled={statusAutoSet}
                      className="form-input"
                      style={{ opacity: statusAutoSet ? 0.6 : 1, cursor: statusAutoSet ? 'not-allowed' : 'pointer' }}
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Blocked">Blocked</option>
                    </select>
                    {statusAutoSet && (
                      <small style={{ color: '#6b7280', fontSize: '12px', marginTop: '4px' }}>
                        Status automatically set based on due date
                      </small>
                    )}
                  </div>
                  <div className="form-actions">
                    <button type="button" className="btn-cancel" onClick={() => {
                      setShowAddTask(false);
                      setStatusAutoSet(false);
                      setNewTask({ 
                        TaskName: '', 
                        Description: '', 
                        DueDate: '',
                        Priority: 'Medium',
                        Status: 'To Do' 
                      });
                    }}>Cancel</button>
                    <button type="submit" className="btn-submit">Add Task</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'milestones' && (
        <div className="milestones-section space-y-4">
          <div className="milestones-header flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold">Project Milestones</h3>
            <button className="btn-add-milestone btn btn-primary" onClick={() => setShowAddMilestone(true)}>+ Add Milestone</button>
          </div>
          <div className="milestones-list grid grid-cols-1 gap-4">
            {milestones.length === 0 ? (
              <Card className="p-12 text-center text-muted-foreground">No milestones yet. Add your first milestone!</Card>
            ) : (
              milestones.map((milestone) => (
                <Card key={milestone.MilestoneID} className="transition-colors cursor-default">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{milestone.MilestoneName}</CardTitle>
                      <Badge className={getMilestoneStatusColor(milestone)}>
                        {getMilestoneStatusText(milestone)}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {milestone.Description && (
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{milestone.Description}</p>
                    )}
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Target Date:</span>
                        <p className="font-medium">{new Date(milestone.TargetDate).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Completion Date:</span>
                        <p className="font-medium">
                          {milestone.CompletionDate 
                            ? new Date(milestone.CompletionDate).toLocaleDateString() 
                            : '—'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
          {/* Add Milestone Modal */}
          {
            showAddMilestone && (
              <div className="modal-overlay">
                <div className="modal-content">
                  <h3 className="text-xl font-semibold mb-4">Add New Milestone</h3>
                  <form onSubmit={handleAddMilestone}>
                    <div className="form-group mb-4">
                      <label htmlFor="milestoneName" className="form-label block text-sm font-medium text-gray-700">Milestone Name</label>
                      <input
                        id="milestoneName"
                        type="text"
                        value={newMilestone.MilestoneName}
                        onChange={e => setNewMilestone({ ...newMilestone, MilestoneName: e.target.value })}
                        className="form-input mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                        required
                      />
                    </div>
                    <div className="form-group mb-4">
                      <label htmlFor="targetDate" className="form-label block text-sm font-medium text-gray-700">Target Date</label>
                      <input
                        id="targetDate"
                        type="date"
                        value={newMilestone.TargetDate}
                        onChange={e => setNewMilestone({ ...newMilestone, TargetDate: e.target.value })}
                        className="form-input mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                        required
                      />
                    </div>
                    <div className="form-group mb-4">
                      <label htmlFor="completionDate" className="form-label block text-sm font-medium text-gray-700">Completion Date</label>
                      <input
                        id="completionDate"
                        type="date"
                        value={newMilestone.CompletionDate}
                        onChange={e => setNewMilestone({ ...newMilestone, CompletionDate: e.target.value })}
                        className="form-input mt-1 block w-full rounded-md border-gray-300 shadow-sm"
                      />
                    </div>
                    <div className="form-actions flex justify-end space-x-2">
                      <button type="button" className="btn-cancel px-4 py-2 border rounded-md text-gray-700" onClick={() => setShowAddMilestone(false)}>Cancel</button>
                      <button type="submit" className="btn-submit px-4 py-2 bg-blue-600 text-white rounded-md">Add Milestone</button>
                    </div>
                  </form>
                </div>
              </div>
            )
          }
        </div>
      )}

      {/* Project Chat for members only */}
      <div className="px-4 pb-8">
        {project && user && <ProjectChat projectId={project.ProjectID} />}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {user && <Sidebar />}
      <div className={user ? 'flex-1 ml-64 flex flex-col' : 'flex-1 flex flex-col'}>
        <main className="flex-1 p-8">
          {content}
        </main>
      </div>
    </div>
  );
};

export default ProjectDetail;