import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { Button } from './ui/button';
import { Input } from './ui/input';

type Attachment = {
  AttachmentID: number;
  FileName: string;
  UploadDate: string;
  Username: string;
  UserID: number;
};

interface Props {
  projectId: number;
  taskId: number;
  currentUserId: number;
}

export const ServerTaskAttachments: React.FC<Props> = ({ projectId, taskId, currentUserId }) => {
  const [items, setItems] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setError(null);
      const res = await apiClient.get(`/projects/${projectId}/tasks/${taskId}/attachments`);
      setItems(res.data);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to load attachments');
      setItems([]);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, taskId]);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    try {
      setLoading(true);
      await apiClient.post(`/projects/${projectId}/tasks/${taskId}/attachments`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await load();
      e.target.value = '';
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (attachmentId: number) => {
    try {
      setLoading(true);
      await apiClient.delete(`/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}`);
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  const onDownload = async (attachmentId: number) => {
    try {
      const res = await apiClient.get(`/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}/download`, {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'attachment';
      link.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Download failed');
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Input type="file" onChange={onUpload} disabled={loading} />
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      <div className="space-y-2">
        {items.map((a) => (
          <div key={a.AttachmentID} className="flex items-center justify-between border rounded p-2">
            <div className="text-sm">
              <div className="font-medium">{a.FileName}</div>
              <div className="text-xs text-muted-foreground">
                by {a.Username} on {new Date(a.UploadDate).toLocaleString()}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => onDownload(a.AttachmentID)}>
                Download
              </Button>
              {a.UserID === currentUserId && (
                <Button variant="destructive" onClick={() => onDelete(a.AttachmentID)}>
                  Delete
                </Button>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="text-sm text-muted-foreground">No attachments</div>}
      </div>
    </div>
  );
};

export default ServerTaskAttachments;


