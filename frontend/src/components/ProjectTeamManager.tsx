import React, { useEffect, useMemo, useState } from 'react';
import apiClient from '../services/apiClient';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useAuth } from '../contexts/AuthContext';

type User = { UserID: number; Username: string; Email?: string };

interface Props {
  projectId: number;
  isLead: boolean;
}

export const ProjectTeamManager: React.FC<Props> = ({ projectId, isLead }) => {
  const { user: currentUser } = useAuth();
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [team, setTeam] = useState<User[]>([]);
  
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teamIds = useMemo(() => new Set(team.map(u => u.UserID)), [team]);
  const selectableUsers = allUsers.filter(u => !teamIds.has(u.UserID) && u.UserID !== parseInt(currentUser?.id || '0'));

  useEffect(() => {
    const load = async () => {
      try {
        setError(null);
        const [usersRes, teamRes] = await Promise.all([
          apiClient.get('/users'),
          apiClient.get(`/projects/${projectId}/team`),
        ]);
        console.log('Loaded users:', usersRes.data);
        console.log('Loaded team:', teamRes.data);
        setAllUsers(usersRes.data || []);
        setTeam(teamRes.data || []);
      } catch (e: any) {
        console.error('Error loading team/users:', e);
        setError(e?.response?.data?.message || 'Failed to load team');
      }
    };
    load();
  }, [projectId]);



  const removeMember = async (userId: number) => {
    try {
      setLoading(true);
      await apiClient.delete(`/projects/${projectId}/team/${userId}`);
      setTeam(prev => prev.filter(u => u.UserID !== userId));
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to remove member');
    } finally {
      setLoading(false);
    }
  };

  if (!isLead) {
    return null;
  }
  const saveTeam = async () => {
    try {
      setLoading(true);
      const userIds = selectedIds.map((s) => Number(s));
      await apiClient.put(`/projects/${projectId}/team`, { userIds });
      // Update local team state to match selection
      const newTeam = allUsers.filter(u => userIds.includes(u.UserID));
      setTeam(newTeam);
      setSelectedIds([]);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to set project team');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <h3 className="font-semibold text-sm">Select Team Members:</h3>
        {/* Checkbox list for selecting multiple team members */}
        {selectableUsers.length > 0 ? (
          <div className="space-y-2 border rounded p-3 bg-gray-50 max-h-64 overflow-y-auto">
            {selectableUsers.map(u => (
              <label key={u.UserID} className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 p-2 rounded">
                <input
                  type="checkbox"
                  value={String(u.UserID)}
                  checked={selectedIds.includes(String(u.UserID))}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedIds([...selectedIds, String(u.UserID)]);
                    } else {
                      setSelectedIds(selectedIds.filter(id => id !== String(u.UserID)));
                    }
                  }}
                  className="w-4 h-4"
                />
                <span className="text-sm">{u.Username}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground p-3 border rounded bg-gray-50">
            {allUsers.length === 0 ? 'Loading users...' : 'All users already in team'}
          </div>
        )}
        {selectableUsers.length > 0 && (
          <div className="flex gap-2 pt-2">
            <Button onClick={saveTeam} disabled={loading || selectedIds.length === 0}>
              Set Team ({selectedIds.length} selected)
            </Button>
            <Button variant="ghost" onClick={() => setSelectedIds([])}>Clear</Button>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold text-sm">Current Team Members:</h3>
        <div className="flex flex-wrap gap-2">
          {team.map(u => (
            <Badge key={u.UserID} variant="secondary" className="flex items-center gap-3 p-2">
              <div className="flex flex-col text-left">
                <span className="font-medium">{u.Username}</span>
                <span className="text-xs text-muted-foreground">{u.Email || 'no-email'}</span>
              </div>
              <button
                className="text-red-600 hover:underline"
                onClick={() => removeMember(u.UserID)}
                disabled={loading}
              >
                remove
              </button>
            </Badge>
          ))}
          {team.length === 0 && <span className="text-sm text-muted-foreground">No team members yet</span>}
        </div>
      </div>
      {error && <div className="text-red-600 text-sm">{error}</div>}
    </div>
  );
};

export default ProjectTeamManager;


