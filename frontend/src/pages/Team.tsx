import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useData } from '@/contexts/DataContext';
import { apiClient } from '@/services/apiClient';
import '../styles/Team.css';

type TeamMember = {
  id: string | number;
  username: string | null | undefined; 
  email: string;
  role: string;
  AvatarUrl?: string;
};

export default function Team() {
  const { users, isLoading: contextLoading } = useData();
  const [members, setMembers] = useState<TeamMember[]>([
    { id: '1', username: 'Manasi13', email: 'ranemanasi13@gmail.com', role: 'Member', AvatarUrl: '' },
    { id: '2', username: 'Sharwari15', email: 'sharwary.rajput@gmail.com', role: 'Member', AvatarUrl: '' },
    { id: '3', username: 'Jay02', email: 'jayrathi122@gmail.com', role: 'Member', AvatarUrl: '' },
    { id: '4', username: 'Raman16', email: 'ramanvhantale@gmail.com', role: 'Member', AvatarUrl: '' },
  ]);
  const [loading, setLoading] = useState(false); // Set to false since data is hardcoded
  const [error, setError] = useState<string | null>(null);

  if (loading || contextLoading) return <div className="team-loading">Loading team members...</div>;
  if (error) return <div className="team-error">{error}</div>;
  if (!members || members.length === 0) return <div className="team-error">No team members available</div>;

  return (
    <div className="team-container">
      <div className="team-header text-left">
        <h1 className="text-3xl font-bold mt-1">Team Members</h1>
        <p className="text-muted-foreground">Meet the people in our organization</p>
      </div>

      <div className="team-grid">
        {members && members.length > 0 ? members.map(member => {
          // Use hardcoded username directly
          const displayName = member.username || (member.email ? String(member.email).split('@')[0] : String(member.id));

          return (
            <div key={member.id} className="team-card">
              {member.AvatarUrl ? (
                <img 
                  src={member.AvatarUrl} 
                  alt={displayName}
                  className="team-avatar"
                />
              ) : (
                <div className="team-avatar" style={{display:'flex',alignItems:'center',justifyContent:'center',background:'#7C3AED',color:'#fff',fontWeight:700,fontSize:'18px'}}>
                  {String(displayName).slice(0,2).toUpperCase()}
                </div>
              )}
              <h3 className="team-name">{displayName}</h3>
              <p className="team-email">{member.email}</p>
              {member.role && (
                <span className={`team-role-badge role-${member.role.toLowerCase()}`}>
                  {member.role}
                </span>
              )}
            </div>
          );
        }) : <p>No team members to display</p>}
      </div>
    </div>
  );
}
