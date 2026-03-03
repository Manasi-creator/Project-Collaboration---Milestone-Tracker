import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { Avatar, AvatarFallback } from './ui/avatar';

type User = { UserID: number; Username: string; Email?: string };

interface Props {
  projectId: number;
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

export const ProjectTeamAvatars: React.FC<Props> = ({ projectId }) => {
  const [team, setTeam] = useState<User[]>([]);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setForbidden(false);
        const res = await apiClient.get(`/projects/${projectId}/team`);
        setTeam(res.data);
      } catch (e: any) {
        if (e?.response?.status === 403) setForbidden(true);
        setTeam([]);
      }
    };
    load();
  }, [projectId]);

  if (forbidden) {
    return <span className="text-xs text-muted-foreground">Restricted</span>;
  }

  const displayed = team.slice(0, 5);
  return (
    <div className="flex items-start gap-3">
      <div className="flex -space-x-2">
        {displayed.map((u) => (
          <Avatar key={u.UserID} className="h-7 w-7 ring-2 ring-background">
            <AvatarFallback className="bg-muted text-xs">{initials(u.Username)}</AvatarFallback>
          </Avatar>
        ))}
        {team.length > 5 && (
          <span className="text-xs ml-2">+{team.length - 5}</span>
        )}
      </div>

      {team.length > 0 && (
        <div className="text-sm text-muted-foreground">
          <strong>Team members:</strong>
          <div className="text-xs text-muted-foreground mt-1">
            {displayed.map(u => (
              <div key={u.UserID} className="leading-tight">
                <span className="font-medium">{u.Username}</span>
                <span className="text-[11px] text-muted-foreground"> — {u.Email || 'no-email'}</span>
              </div>
            ))}
            {team.length > 5 && <div className="text-xs">+{team.length - 5} more</div>}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectTeamAvatars;


