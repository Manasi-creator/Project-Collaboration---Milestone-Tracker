import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchProjectById, updateProject } from '../services/ProjectTaskService';
import { useToast } from '@/hooks/use-toast';
import '../styles/EditProject.css';
import { useAuth } from '@/contexts/AuthContext';

interface FormProject {
  ProjectName: string;
  Description: string;
  StartDate: string;
  DueDate: string;
  Status: string;
  ProjectLeadID: string; // Always string in form state
}

export const EditProject: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [project, setProject] = useState<FormProject>({
    ProjectName: '',
    Description: '',
    StartDate: '',
    DueDate: '',
    Status: 'Planned',
    ProjectLeadID: ''
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      loadProject();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadProject = async () => {
    try {
      setLoading(true);
      const data = await fetchProjectById(parseInt(id!));

      // Authorization: only project lead may access edit
      if (user && data.ProjectLeadID !== parseInt(user.id)) {
        toast({
          title: 'Access Denied',
          description: 'Only the Project Lead can edit this project.',
          variant: 'destructive'
        });
        navigate(`/projects/${id}`);
        return;
      }
      
      // Convert received data to form state (always string for ProjectLeadID)
      setProject({
        ProjectName: data.ProjectName || '',
        Description: data.Description || '',
        StartDate: data.StartDate?.split('T')[0] || '',
        DueDate: data.DueDate?.split('T')[0] || '',
        Status: data.Status || 'Planned',
        ProjectLeadID: 
          data.ProjectLeadID !== undefined && data.ProjectLeadID !== null 
          ? String(data.ProjectLeadID) 
          : ''
      });
    } catch (error) {
      console.error('Failed to load project:', error);
      toast({
        title: 'Error',
        description: 'Failed to load project details.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setProject(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Build payload for backend: Convert string ProjectLeadID to number or null
  const buildUpdatePayload = () => {
    const payload: any = {
      ProjectName: project.ProjectName,
      Description: project.Description,
      StartDate: project.StartDate,
      DueDate: project.DueDate,
      Status: project.Status,
      // CRITICAL: Convert to number or null for backend
      ProjectLeadID: project.ProjectLeadID === '' ? null : Number(project.ProjectLeadID)
    };
    return payload;
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!project.ProjectName || !project.Description) {
      toast({
        title: 'Validation Error',
        description: 'Project name and description are required.',
        variant: 'destructive'
      });
      return;
    }

    try {
      setSaving(true);
      const payload = buildUpdatePayload();
      
      await updateProject(parseInt(id!), payload);

      toast({
        title: 'Success',
        description: 'Project updated successfully!',
      });

      setTimeout(() => {
        navigate(`/projects/${id}`);
      }, 1000);
    } catch (error: any) {
      console.error('Failed to update project:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save changes.',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="edit-project-loading">Loading...</div>;
  }

  return (
    <div className="edit-project-container">
      <button 
        className="btn-back" 
        onClick={() => navigate(`/projects/${id}`)}
      >
        ← Back to Project
      </button>

      <h1>Edit Project</h1>

      <form onSubmit={handleSaveChanges} className="edit-project-form">
        <div className="form-group">
          <label className="form-label">Project Name *</label>
          <input
            type="text"
            name="ProjectName"
            value={project.ProjectName}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter project name"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description *</label>
          <textarea
            name="Description"
            value={project.Description}
            onChange={handleChange}
            className="form-textarea"
            placeholder="Enter project description"
            rows={4}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Start Date</label>
          <input
            type="date"
            name="StartDate"
            value={project.StartDate}
            onChange={handleChange}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Due Date *</label>
          <input
            type="date"
            name="DueDate"
            value={project.DueDate}
            onChange={handleChange}
            className="form-input"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            name="Status"
            value={project.Status}
            onChange={handleChange}
            className="form-select"
          >
            <option value="Planned">Planned</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Project Lead ID (Optional)</label>
          <input
            type="text"
            name="ProjectLeadID"
            value={project.ProjectLeadID}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter project lead user ID"
          />
          <small style={{ color: '#666', marginTop: '4px', display: 'block' }}>
            Leave blank if no lead is assigned
          </small>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate(`/projects/${id}`)}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-save"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProject;