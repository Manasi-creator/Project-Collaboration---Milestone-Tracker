import React, { useEffect, useState } from 'react';
import {
  fetchProjectLeads,
  createProject,
  ProjectLead,
  Project,
} from '../services/ProjectTaskService';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated: (project: Project) => void;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  isOpen,
  onClose,
  onProjectCreated,
}) => {
  // Form States
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [projectLeadID, setProjectLeadID] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Planned');

  // 🛑 ADDED: States for project leads dropdown
  const [projectLeads, setProjectLeads] = useState<ProjectLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // 🛑 NEW: Fetch project leads when modal opens
  useEffect(() => {
    if (isOpen) {
      loadProjectLeads();
    }
  }, [isOpen]);

  const loadProjectLeads = async () => {
    try {
      setLeadsLoading(true);
      setLeadsError(null);
      const leads = await fetchProjectLeads();
      setProjectLeads(leads);
    } catch (error) {
      console.error('Failed to load project leads:', error);
      setLeadsError('Failed to load project leads. Please try again.');
    } finally {
      setLeadsLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);

    // Validation
    if (!projectName.trim()) {
      setSubmitError('Project name is required');
      return;
    }
    if (!description.trim()) {
      setSubmitError('Description is required');
      return;
    }
    if (!projectLeadID) {
      setSubmitError('Please select a project lead');
      return;
    }
    if (!startDate) {
      setSubmitError('Start date is required');
      return;
    }
    if (!dueDate) {
      setSubmitError('Due date is required');
      return;
    }

    try {
      setIsSubmitting(true);

      const newProject = await createProject({
        ProjectName: projectName,
        Description: description,
        ProjectLeadID: parseInt(projectLeadID), // 🛑 IMPORTANT: Convert to number
        StartDate: startDate,
        DueDate: dueDate,
        Status: status,
      });

      setSubmitSuccess(true);
      onProjectCreated(newProject);

      // Reset form
      setTimeout(() => {
        setProjectName('');
        setDescription('');
        setProjectLeadID('');
        setStartDate('');
        setDueDate('');
        setStatus('Planned');
        setSubmitSuccess(false);
        onClose();
      }, 1500);
    } catch (error: any) {
      console.error('Error creating project:', error);
      setSubmitError(
        error.response?.data?.message ||
        'Failed to create project. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Create New Project</h2>
          <button 
            className="close-btn" 
            onClick={onClose}
            disabled={isSubmitting}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleCreateProject} className="modal-form">
          {/* Success Message */}
          {submitSuccess && (
            <div className="success-message">
              ✅ Project created successfully!
            </div>
          )}

          {/* Error Message */}
          {submitError && (
            <div className="error-message">
              ❌ {submitError}
            </div>
          )}

          {/* Project Name */}
          <div className="form-group">
            <label htmlFor="projectName">
              Project Name <span className="required">*</span>
            </label>
            <input
              id="projectName"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Enter project name"
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="description">
              Description <span className="required">*</span>
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter project description"
              disabled={isSubmitting}
              required
              rows={4}
            />
          </div>

          {/* 🛑 UPDATED: Project Lead Dropdown */}
          <div className="form-group">
            <label htmlFor="projectLead">
              Project Lead <span className="required">*</span>
            </label>
            {leadsLoading ? (
              <div className="loading-message">Loading project leads...</div>
            ) : leadsError ? (
              <div className="error-inline">
                {leadsError}
                <button
                  type="button"
                  onClick={loadProjectLeads}
                  className="retry-btn"
                >
                  Retry
                </button>
              </div>
            ) : (
              <select
                id="projectLead"
                value={projectLeadID}
                onChange={(e) => setProjectLeadID(e.target.value)}
                disabled={isSubmitting}
                required
              >
                <option value="">Select Project Lead</option>
                {projectLeads.map((lead) => (
                  <option key={lead.UserID} value={lead.UserID}>
                    {lead.Username}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Status */}
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={isSubmitting}
            >
              <option value="Planned">Planned</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          {/* Start Date */}
          <div className="form-group">
            <label htmlFor="startDate">
              Start Date <span className="required">*</span>
            </label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Due Date */}
          <div className="form-group">
            <label htmlFor="dueDate">
              Due Date <span className="required">*</span>
            </label>
            <input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Action Buttons */}
          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || leadsLoading}
            >
              {isSubmitting ? 'Creating...' : 'Create Project'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
    
  );
};

export default CreateProjectModal;