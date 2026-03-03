import React, { useEffect, useState, useMemo } from 'react';
import CreateProjectModal from '../components/CreateProjectModal';
import { fetchAllProjects, Project, deleteProject } from '../services/ProjectTaskService';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import '../styles/Projects.css';
import ProjectTeamAvatars from '@/components/ProjectTeamAvatars';

export const Projects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  // Filter states
  const [leadFilter, setLeadFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const statusOptions = ['Planned', 'Active', 'Completed', 'Archived'];

  // Get unique project leads for filter
  const uniqueLeads = useMemo(() => {
    const leads = new Set<string>();
    projects.forEach(p => {
      if (p.ProjectLeadName) leads.add(p.ProjectLeadName);
    });
    return Array.from(leads).sort();
  }, [projects]);

  useEffect(() => {
    loadProjects();
  }, [refreshTrigger]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const projectsData = await fetchAllProjects();
      setProjects(projectsData);
    } catch (err) {
      console.error('Failed to load projects:', err);
      setError('Failed to load projects. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectCreated = (newProject: Project) => {
    setProjects([newProject, ...projects]);
    setRefreshTrigger(prev => prev + 1);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
  };

  const handleEditProject = (projectId: number) => navigate(`/projects/${projectId}/edit`);

  // ✅ UPDATED: Delete handler - only project lead can delete
  const handleDeleteProject = async (projectId: number) => {
    if (!window.confirm(`Are you sure you want to delete this project? All linked tasks will be deleted.`)) return;
    
    try {
      await deleteProject(projectId);
      setProjects(prev => prev.filter(p => p.ProjectID !== projectId));
      alert('Project and all tasks deleted successfully!');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || 'Delete failed. Please try again.';
      alert(errorMessage);
      console.error('Delete error:', error);
    }
  };

  const handleProjectClick = (projectId: number) => {
    navigate(`/projects/${projectId}`);
  };

  // ✅ NEW: Check if current user is the project lead
  const isProjectLead = (projectLeadID: number | null): boolean => {
    if (!user || !projectLeadID) return false;
    return parseInt(user.id) === projectLeadID;
  };

  // Filtered projects
  const filteredProjects = useMemo(() => {
    let result = [...projects];

    if (leadFilter) {
      result = result.filter(p => p.ProjectLeadName === leadFilter);
    }

    if (statusFilter) {
      result = result.filter(p => p.Status === statusFilter);
    }

    return result;
  }, [projects, leadFilter, statusFilter]);

  const resetFilters = () => {
    setLeadFilter('');
    setStatusFilter('');
  };

  if (loading) {
    return <div className="loading-container">Loading projects...</div>;
  }

  if (error) {
    return (
      <div className="error-container">
          <p>{error}</p>
        <button onClick={() => setRefreshTrigger(prev => prev + 1)}>Retry</button>
      </div>
    );
  }

  return (
    <div className="projects-container">
      <h1 className="text-3xl font-bold">Projects</h1>
      <p className="text-muted-foreground mt-1">View projects and manage tasks and milestones across projects.</p>

      {/* Filter Section */}
      <div className="filter-section" style={{ marginTop: '16px', marginBottom: '16px', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
        <div className="filter-controls" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="filter-group">
            <label htmlFor="lead-filter" className="filter-label" style={{ marginRight: '8px' }}>
              Project Lead:
            </label>
            <select
              id="lead-filter"
              value={leadFilter}
              onChange={(e) => setLeadFilter(e.target.value)}
              style={{ padding: '8px', borderRadius: '4px', border: '1px solid var(--border)' }}
            >
              <option value="">All Leads</option>
              {uniqueLeads.map((lead) => (
                <option key={lead} value={lead}>
                  {lead}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="status-filter" className="filter-label" style={{ marginRight: '8px' }}>
              Status:
            </label>
            <select
              id="status-filter"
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
          </div>

          <button onClick={resetFilters} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
            Reset Filters
          </button>

          <span className="text-sm text-muted-foreground" style={{ marginLeft: 'auto' }}>
            Showing {filteredProjects.length} of {projects.length} projects
          </span>
        </div>
      </div>

      <h1 className="text-3xl font-bold">Projects</h1>
      <p className="text-muted-foreground mt-1">View projects and manage tasks and milestones across projects.</p> &nbsp;
      <button 
        className="btn btn-primary create-project-btn"
        onClick={() => setIsModalOpen(true)}
      >
          + Create New Project
        </button> &nbsp;

      {isModalOpen && (
      <CreateProjectModal
        isOpen={isModalOpen}
          onProjectCreated={handleProjectCreated}
        onClose={handleModalClose}
      />
      )}

      {projects.length === 0 ? (
        <div className="empty-state">
          <p>No projects found</p>
          <button
            className="btn btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            Create Your First Project
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <div 
              key={project.ProjectID}
              className="project-card"
              onClick={() => handleProjectClick(project.ProjectID)}
            >
              {/* Card Header */}
              <div className="project-header">
                <div className="project-name-section">
                  <div className="project-name-row">
                    <span className="project-name-label">Project Name:</span>
                    <span className="project-name-value">{project.ProjectName}</span>
                  </div>
                </div>
                <span className={`status-badge status-${project.Status.toLowerCase()}`}>
                  {project.Status}
                </span>
              </div>

              {/* Card Content */}
              <div className="project-description-section">
                <div className="project-description-row">
                  <span className="project-description-label">Project Description:</span>
                  <span className="project-description-value">{project.Description}</span>
                </div>
                <div className="mt-2">
                  <ProjectTeamAvatars projectId={project.ProjectID} />
                </div>
              </div>

              <div className="project-details">
                <div className="detail-row">
                  <span className="detail-label">Lead:</span>
                  <span className="detail-value">{project.ProjectLeadName || 'Unassigned'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Start Date:</span>
                  <span className="detail-value">{new Date(project.StartDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Due Date:</span>
                  <span className="detail-value">{new Date(project.DueDate).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}</span>
                </div>
              </div>

              {/* Actions Button Group */}
              <div className="button-group">
                <button
                  className="btn btn-primary project-btn view-details-btn"
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    handleProjectClick(project.ProjectID); 
                  }}
                >
                  View Details
                </button>

                <button
                  className="btn btn-secondary project-btn edit-btn"
                  disabled={!isProjectLead(project.ProjectLeadID)}
                  title={
                    isProjectLead(project.ProjectLeadID)
                      ? 'Edit this project'
                      : 'Only the Project Lead can edit this project'
                  }
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    if (isProjectLead(project.ProjectLeadID)) {
                      handleEditProject(project.ProjectID);
                    } else {
                      alert('Only the Project Lead can edit this project.');
                    }
                  }}
                >
                  Edit
                </button>

                <button
                  className="btn btn-danger project-btn delete-btn"
                  disabled={!isProjectLead(project.ProjectLeadID)} // ✅ Disabled if not lead
                  title={
                    isProjectLead(project.ProjectLeadID) 
                      ? 'Delete this project' 
                      : 'Only the Project Lead can delete this project'
                  }
                  onClick={(e) => { 
                    e.stopPropagation();
                    if (isProjectLead(project.ProjectLeadID)) {
                      handleDeleteProject(project.ProjectID);
                    } else {
                      alert('Only the Project Lead can delete this project.');
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Projects;
