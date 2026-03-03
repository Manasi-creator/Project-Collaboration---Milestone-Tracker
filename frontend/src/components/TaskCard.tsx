// src/components/TaskCard.tsx

import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Task, TaskPriority, TaskStatus, User } from '@/types'; // Import required types

interface TaskCardProps {
  task: Task;
  assignedUser?: User; // Optional user object for display
}

// Helper to get priority color
const getPriorityDisplay = (priority: TaskPriority) => {
    switch (priority) {
        case 'High': return 'text-red-600 border-red-200 bg-red-50';
        case 'Medium': return 'text-yellow-600 border-yellow-200 bg-yellow-50';
        case 'Low': return 'text-green-600 border-green-200 bg-green-50';
        default: return 'text-gray-600 border-gray-200 bg-gray-50';
    }
};

// Helper to get status color
const getStatusDisplay = (status: TaskStatus) => {
    switch (status) {
      case 'Completed': return 'bg-green-500 text-white';
      case 'In Progress': return 'bg-blue-500 text-white';
      case 'Blocked': return 'bg-red-500 text-white';
      case 'To Do': return 'bg-gray-400 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };


export default function TaskCard({ task, assignedUser }: TaskCardProps) {
  return (
    // Link to the specific task detail page
    <Link to={`/tasks/${task.id}`} className="block">
      <Card className="hover:shadow-lg transition-shadow duration-200 border-l-4 border-primary/70">
        <CardContent className="p-4 flex flex-col space-y-2">
          <div className="flex justify-between items-start">
            <h4 className="text-lg font-semibold truncate hover:text-primary transition-colors">
              {task.name}
            </h4>
            
            <Badge 
              variant="outline"
              className={getPriorityDisplay(task.priority)}
            >
              {task.priority}
            </Badge>
          </div>
          
          <p className="text-sm text-muted-foreground line-clamp-2">
            {task.description}
          </p>

          <div className="flex justify-between items-center text-xs pt-1">
            <Badge className={getStatusDisplay(task.status)}>{task.status}</Badge>
            
            <div className="text-muted-foreground">
              Due: {task.dueDate} | {assignedUser ? `Assigned to: ${assignedUser.username}` : 'Unassigned'}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}