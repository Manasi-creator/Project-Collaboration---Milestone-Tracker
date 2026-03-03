import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { TaskPriority, TaskStatus } from '@/types';
import { fetchTasksByUser } from '@/services/ProjectTaskService';
import * as XLSX from 'xlsx';

export type TaskRow = {
  id: string;
  name: string; 
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedToId: string;
  projectId: string;
  assignee?: string;
  dueDate: string;
};

export default function Tasks() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');

  const priorityOptions: (TaskPriority | 'All')[] = ['All', 'High', 'Medium', 'Low'];
  const statusOptions: (TaskStatus | 'All')[] = ['All', 'To Do', 'In Progress', 'Completed', 'Blocked'];

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const apiTasks = await fetchTasksByUser();
        const mapped = apiTasks.map(t => ({
          id: t.TaskID.toString(),
          name: t.TaskName,
          description: t.Description || '',
          priority: t.Priority as TaskPriority,
          status: t.Status as TaskStatus,
          assignedToId: t.AssignedToID?.toString?.() || (user?.id ?? ''),
          projectId: t.ProjectID?.toString?.() || '',
          assignee: t.Assignee || 'Unassigned',
          dueDate: t.DueDate,
        }));
        setTasks(mapped);
      } catch (e) {
        console.error('Error fetching tasks:', e);
        setError('Failed to load tasks');
        toast({
          title: 'Error',
          description: 'Failed to load tasks',
          variant: 'destructive',
        });
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, toast]);

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesPriority = priorityFilter === 'All' || task.priority === priorityFilter;
      const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
      return matchesPriority && matchesStatus;
    });
  }, [tasks, priorityFilter, statusFilter]);

  const exportToExcel = () => {
    if (filteredTasks.length === 0) {
      toast({
        title: 'No Data',
        description: 'No tasks to export with current filters',
        variant: 'destructive',
      });
      return;
    }

    try {
      const exportData = filteredTasks.map((task) => ({
        'Task ID': task.id,
        'Task Name': task.name,
        'Description': task.description,
        'Assignee': task.assignee,
        'Status': task.status,
        'Priority': task.priority,
        'Due Date': new Date(task.dueDate).toLocaleDateString('en-US'),
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Tasks');

      worksheet['!cols'] = [
        { wch: 10 },
        { wch: 25 },
        { wch: 30 },
        { wch: 20 },
        { wch: 12 },
        { wch: 10 },
        { wch: 12 },
      ];

      const fileName = `tasks-${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(workbook, fileName);

      toast({
        title: 'Success',
        description: `Exported ${filteredTasks.length} tasks`,
      });
    } catch (err: any) {
      console.error('Export error:', err);
      toast({
        title: 'Export Error',
        description: 'Failed to export tasks',
        variant: 'destructive',
      });
    }
  };

  const resetFilters = () => {
    setPriorityFilter('All');
    setStatusFilter('All');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">All Tasks</h1>
        <p className="text-muted-foreground">Loading tasks...</p>
      </div>
    );
  }

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'High': return 'bg-destructive';
      case 'Medium': return 'bg-yellow-500';
      case 'Low': return 'bg-green-500';
      default: return 'bg-secondary';
    }
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'Completed': return 'bg-green-500';
      case 'In Progress': return 'bg-primary';
      case 'Blocked': return 'bg-destructive';
      case 'To Do': return 'bg-secondary';
      default: return 'bg-secondary';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">All Tasks</h1>
        <p className="text-muted-foreground mt-1">View and manage all tasks across projects</p>
      </div>

      <div className="flex gap-4 items-center">
        <Select value={priorityFilter} onValueChange={(value: any) => setPriorityFilter(value)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Priorities</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            <SelectItem value="To Do">To Do</SelectItem>
            <SelectItem value="In Progress">In Progress</SelectItem>
            <SelectItem value="Blocked">Blocked</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
          </SelectContent>
        </Select>

        <button 
          onClick={resetFilters}
          className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80"
        >
          Reset
        </button>

        <button 
          onClick={exportToExcel}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 ml-auto"
        >
          📥 Export to Excel ({filteredTasks.length})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredTasks.map(task => {
          return (
              <Card key={task.id} className="transition-colors cursor-default">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{task.name}</CardTitle>
                    <div className="flex gap-2">
                      <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                      <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{task.description}</p>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Assigned to:</span>
                      <p className="font-medium">You</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Assigned to:</span>
                      <p className="font-medium">{task.assignee}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Due Date:</span>
                      <p className="font-medium">{new Date(task.dueDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
          );
        })}
      </div>

      {filteredTasks.length === 0 && (
        <Card className="p-12">
          <p className="text-center text-muted-foreground">No tasks found</p>
        </Card>
      )}
    </div>
  );
}
