import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp } from 'lucide-react';
import { fetchTasksByUser, fetchAllProjects, Task, Project } from '@/services/ProjectTaskService';
import { useToast } from '@/hooks/use-toast';

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData(); 
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // Fetch tasks assigned to logged-in user
      const userTasks = await fetchTasksByUser();
      setTasks(userTasks || []);
      
      // Fetch all projects and filter active ones
      const allProjects = await fetchAllProjects();
      setProjects(allProjects || []);
      
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Map API tasks to Dashboard format
  const myTasks = tasks.map(t => ({
    id: t.TaskID.toString(),
    name: t.TaskName,
    description: t.Description || '',
    priority: t.Priority,
    status: t.Status,
    assignedToId: t.AssignedToID.toString(),
    projectId: t.ProjectID.toString(),
    dueDate: t.DueDate,
  }));

  // Map and filter active projects
  const activeProjects = projects
    .filter(p => p.Status === 'Active')
    .map(p => ({
      id: p.ProjectID.toString(),
      name: p.ProjectName,
      description: p.Description,
      status: p.Status,
      leadId: p.ProjectLeadID.toString(),
      startDate: p.StartDate,
      dueDate: p.DueDate,
      leadName: p.ProjectLeadName || '',
      ProjectID: p.ProjectID,
      ProjectName: p.ProjectName
    }));

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-destructive';
      case 'Medium': return 'bg-yellow-500';
      case 'Low': return 'bg-green-500';
      default: return 'bg-muted';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'bg-green-500';
      case 'In Progress': return 'bg-primary';
      case 'Blocked': return 'bg-destructive';
      default: return 'bg-muted';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Loading...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome back, {user?.username}!</h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your projects</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="cursor-default">
          <CardHeader>
            <CardTitle>My Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {myTasks.slice(0, 5).map(task => {
                const project = activeProjects.find(p => p.id === task.projectId) || projects.find(p => p.ProjectID.toString() === task.projectId);
                return (
                    <div key={task.id} className="p-3 rounded-lg bg-secondary cursor-default">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{task.name}</p>
                        <div className={`w-2 h-2 rounded-full ${getPriorityColor(task.priority)}`} />
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={getStatusColor(task.status)}>
                          {task.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {project ? project.ProjectName : 'Unnamed Project'}
                        </span>
                      </div>
                    </div>
                );
              })}
              {myTasks.length === 0 && (
                <p className="text-muted-foreground text-center py-4">No tasks assigned</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-default">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp size={20} />
              Active Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activeProjects.slice(0, 4).map(project => {
                // Calculate progress from tasks we have for this project
                const allProjectTasks = tasks.filter(t => t.ProjectID.toString() === project.id);
                const completedTasks = allProjectTasks.filter(t => t.Status === 'Completed').length;
                const progress = allProjectTasks.length > 0 
                  ? Math.round((completedTasks / allProjectTasks.length) * 100) 
                  : 0;

                return (
                    <div key={project.id} className="p-3 rounded-lg bg-secondary cursor-default">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{project.name || project.ProjectName}</p>
                        <span className="text-sm text-primary font-semibold">{progress}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">Lead: {project.leadName || 'Unassigned'}</p>
                    </div>
                );
              })}
              {activeProjects.length === 0 && (
                <p className="text-muted-foreground text-center py-4">No active projects</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
