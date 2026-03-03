import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Upload, MessageSquare, Trash2 } from 'lucide-react';
import { TaskPriority, TaskStatus } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { tasks, projects, users, comments, attachments, updateTask, addComment, addAttachment, deleteAttachment } = useData();
  const { toast } = useToast();
  
  const task = tasks.find(t => t.id === id);
  const project = task ? projects.find(p => p.id === task.projectId) : null;
  const taskComments = comments.filter(c => c.taskId === id);
  const taskAttachments = attachments.filter(a => a.taskId === id);

  const [editedTask, setEditedTask] = useState(task);
  const [newComment, setNewComment] = useState('');

  if (!task || !editedTask) {
    return <div>Task not found</div>;
  }

  // 1. UPDATED: Made asynchronous with validation and error handling
  const handleSave = async () => {
    try {
      // Basic validation
      if (!editedTask.name || !editedTask.assignedToId || !editedTask.dueDate) {
        toast({
          title: 'Validation Failed',
          description: 'Task name, assignee, and due date cannot be empty.',
          variant: 'destructive',
        });
        return;
      }

      await updateTask(task.id, editedTask);
      toast({
        title: 'Changes Saved',
        description: 'Task has been updated successfully.',
      });
    } catch (error) {
      console.error('Failed to update task:', error);
      toast({
        title: 'Update Failed',
        description: 'Could not save changes to the task. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // 2. UPDATED: Comment creation now uses 'content' instead of 'text'
  const handleAddComment = async () => {
    if (!newComment.trim() || !user) {
      return;
    }
    
    try {
      await addComment({
        taskId: task.id,
        userId: user.id,
        // 🛑 FIX: Changed 'text' to 'content'
        content: newComment
      });
      setNewComment('');
      toast({
        title: 'Comment Posted',
        description: 'Your comment has been added successfully.',
      });
    } catch (error) {
      console.error('Failed to add comment:', error);
      toast({
        title: 'Post Failed',
        description: 'Could not post comment. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // 3. UPDATED: Attachment creation now uses 'filePath' instead of 'url'
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await addAttachment({
          taskId: task.id,
          userId : user.id,
          fileName: file.name,
          // 🛑 FIX: Changed 'url' to 'filePath' (or whatever your type uses for the link)
          filePath: URL.createObjectURL(file) 
        });
        toast({
          title: 'File Uploaded',
          description: `"${file.name}" has been uploaded successfully.`,
        });
        // Clear the file input after successful upload
        e.target.value = ''; 
      } catch (error) {
        console.error('Failed to upload file:', error);
        toast({
          title: 'Upload Failed',
          description: `Could not upload "${file.name}". Please try again.`,
          variant: 'destructive',
        });
      }
    }
  };

  // 4. Already asynchronous and error-handled
  const handleDeleteAttachment = async (attachmentId: string, fileName: string) => {
    try {
      await deleteAttachment(attachmentId);
      toast({
        title: 'Attachment Deleted',
        description: `"${fileName}" has been removed successfully.`,
      });
    } catch (error) {
      console.error('Failed to delete attachment:', error);
      toast({
        title: 'Deletion Failed',
        description: `Could not delete "${fileName}". Please try again.`,
        variant: 'destructive',
      });
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'High': return 'text-destructive';
      case 'Medium': return 'text-yellow-500';
      case 'Low': return 'text-green-500';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to={`/projects/${project?.id}`}>
          <Button variant="ghost" className="gap-2 mb-4">
            <ArrowLeft size={20} />
            Back to {project?.name}
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Task Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="taskName">Task Name</Label>
                <Input
                  id="taskName"
                  value={editedTask.name}
                  onChange={(e) => setEditedTask({ ...editedTask, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={editedTask.description}
                  onChange={(e) => setEditedTask({ ...editedTask, description: e.target.value })}
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select 
                    value={editedTask.priority} 
                    onValueChange={(value: TaskPriority) => setEditedTask({ ...editedTask, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="High">
                        <span className={getPriorityColor('High')}>High</span>
                      </SelectItem>
                      <SelectItem value="Medium">
                        <span className={getPriorityColor('Medium')}>Medium</span>
                      </SelectItem>
                      <SelectItem value="Low">
                        <span className={getPriorityColor('Low')}>Low</span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select 
                    value={editedTask.status} 
                    onValueChange={(value: TaskStatus) => setEditedTask({ ...editedTask, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="To Do">To Do</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Blocked">Blocked</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Assigned To</Label>
                  <Select 
                    value={editedTask.assignedToId} 
                    onValueChange={(value) => setEditedTask({ ...editedTask, assignedToId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.username}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dueDate">Due Date</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={editedTask.dueDate}
                    onChange={(e) => setEditedTask({ ...editedTask, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <Button onClick={handleSave} className="w-full">
                Save Changes
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare size={20} />
                Comments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {taskComments.map(comment => {
                  const commenter = users.find(u => u.id === comment.userId);
                  return (
                    <div key={comment.id} className="p-4 rounded-lg bg-secondary">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium text-sm">{commenter?.username}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(comment.timestamp).toLocaleString()}
                        </p>
                      </div>
                      {/* 🛑 FIX: Changed 'comment.text' to 'comment.content' for display */}
                      <p className="text-sm">{comment.content}</p> 
                    </div>
                  );
                })}
                {taskComments.length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No comments yet</p>
                )}
              </div>

              <div className="space-y-2">
                <Textarea
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                />
                <Button onClick={handleAddComment} className="w-full">
                  Post Comment
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload size={20} />
                Attachments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {taskAttachments.map(attachment => (
                  <div key={attachment.id} className="p-3 rounded-lg bg-secondary flex items-start justify-between">
                    <div>
                      <p className="font-medium text-sm">{attachment.fileName}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(attachment.uploadDate).toLocaleDateString()}
                      </p>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                          <Trash2 size={16} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Attachment</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{attachment.fileName}"?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteAttachment(attachment.id, attachment.fileName)} className="bg-destructive hover:bg-destructive/90">
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))}
                {taskAttachments.length === 0 && (
                  <p className="text-muted-foreground text-sm text-center py-4">No attachments</p>
                )}
              </div>

              <div>
                <Input
                  type="file"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}