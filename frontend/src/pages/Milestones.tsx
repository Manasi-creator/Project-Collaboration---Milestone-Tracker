import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { fetchAllMilestones } from '@/services/ProjectTaskService';
import type { Milestone } from '@/services/ProjectTaskService';

export default function Milestones() {
  const [milestones, setMilestones] = useState<Array<Milestone & { ProjectName?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Filter states
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const statusOptions = ['Completed', 'On Track', 'Overdue'];

  // Get unique project names for filter
  const uniqueProjects = useMemo(() => {
    const projects = new Set<string>();
    milestones.forEach(m => {
      if (m.ProjectName) projects.add(m.ProjectName);
    });
    return Array.from(projects).sort();
  }, [milestones]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const apiMilestones = await fetchAllMilestones();
        setMilestones(apiMilestones);
      } catch (e) {
        console.error('Error loading milestones:', e);
        setError('Failed to load milestones');
        toast({
          title: 'Error',
          description: 'Failed to load milestones',
          variant: 'destructive',
        });
        setMilestones([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [toast]);

  const getStatusColor = (milestone: Milestone & { ProjectName?: string }) => {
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

  const getStatusText = (milestone: Milestone & { ProjectName?: string }) => {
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

  // Filtered milestones
  const filteredMilestones = useMemo(() => {
    let result = [...milestones];

    if (projectFilter) {
      result = result.filter(m => m.ProjectName === projectFilter);
    }

    if (statusFilter) {
      result = result.filter(m => getStatusText(m) === statusFilter);
    }

    return result;
  }, [milestones, projectFilter, statusFilter]);

  const resetFilters = () => {
    setProjectFilter('');
    setStatusFilter('');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">All Milestones</h1>
          <p className="text-muted-foreground mt-1">View and manage all milestones across projects</p>
        </div>
        <Card className="p-12">
          <p className="text-center text-muted-foreground">Loading milestones...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">All Milestones</h1>
        <p className="text-muted-foreground mt-1">View and manage all milestones across projects</p>
      </div>

      {/* Filter Section */}
      <div className="flex gap-4 items-center" style={{ padding: '12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          style={{ padding: '8px', borderRadius: '4px', border: '1px solid var(--border)' }}
        >
          <option value="">All Projects</option>
          {uniqueProjects.map((project) => (
            <option key={project} value={project}>
              {project}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '8px', borderRadius: '4px', border: '1px solid var(--border)' }}
        >
          <option value="">All Status</option>
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <button onClick={resetFilters} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
          Reset Filters
        </button>

        <span className="text-sm text-muted-foreground" style={{ marginLeft: 'auto' }}>
          Showing {filteredMilestones.length} of {milestones.length} milestones
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredMilestones.map(milestone => {
          return (
            <Card key={milestone.MilestoneID} className="transition-colors cursor-default">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{milestone.MilestoneName}</CardTitle>
                  <Badge className={getStatusColor(milestone)}>
                    {getStatusText(milestone)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {milestone.Description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{milestone.Description}</p>
                )}
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Project:</span>
                    <p className="font-medium">{milestone.ProjectName || `Project ${milestone.ProjectID}`}</p>
                  </div>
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
          );
        })}
      </div>

      {filteredMilestones.length === 0 && (
        <Card className="p-12">
          <p className="text-center text-muted-foreground">No milestones found</p>
        </Card>
      )}
    </div>
  );
}

