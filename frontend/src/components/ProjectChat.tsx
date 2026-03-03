import React, { useEffect, useRef, useState } from 'react';
import apiClient from '../services/apiClient';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useAuth } from '@/contexts/AuthContext';
import ConfirmModal from './ConfirmModal';

type Message = {
  MessageID: number;
  ProjectID: number;
  UserID: number;
  Username: string;
  message: string;
  CreatedAt?: string | number;
  UpdatedAt?: string | number;
};

interface Props {
  projectId: number;
}

export const ProjectChat: React.FC<Props> = ({ projectId }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const { user } = useAuth();
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [projectLeadId, setProjectLeadId] = useState<number | null>(null);
  const [savedMessageId, setSavedMessageId] = useState<number | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const load = async () => {
    try {
      setForbidden(false);
      const res = await apiClient.get(`/projects/${projectId}/chat`);
      setMessages(res.data);
    } catch (e: any) {
      if (e?.response?.status === 403) setForbidden(true);
    }
  };

  useEffect(() => {
    load();
    timerRef.current = window.setInterval(load, 4000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [projectId]);

  // fetch project metadata (lead id) once
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiClient.get(`/projects/${projectId}`);
        if (mounted && res?.data?.ProjectLeadID) setProjectLeadId(Number(res.data.ProjectLeadID));
      } catch (err) {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, [projectId]);

  const send = async () => {
    if (!text.trim()) return;
    try {
      setLoading(true);
      const res = await apiClient.post(`/projects/${projectId}/chat`, { content: text.trim() });
      setMessages((prev) => [...prev, res.data]);
      setText('');
    } catch (e) {
      // ignore for brevity
    } finally {
      setLoading(false);
    }
  };

  const EMOJIS = ['😀','😃','😄','😁','😆','😅','😂','😊','😍','😎','😉','🙂','🤗','🤔','😇','🤩','😴','😡','👍','🎉'];
  const onInlineEmojiClick = (emoji:string) => {
    setText((t) => t + emoji);
    setShowEmoji(false);
  };

  const startEdit = (m: Message) => {
    setEditingId(m.MessageID);
    setEditingText(m.message);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  const saveEdit = async () => {
    if (!editingText.trim() || editingId == null) return;
    try {
      const res = await apiClient.put(`/projects/${projectId}/chat/${editingId}`, { content: editingText.trim() });
      const updated: Message = res.data;
  // update the message with returned row (includes CreatedAt)
  setMessages((prev) => prev.map(m => (m.MessageID === editingId ? { ...m, message: updated.message, CreatedAt: updated.CreatedAt } : m)));
  // show saved confirmation
  setSavedMessageId(editingId);
  setTimeout(() => setSavedMessageId(null), 2500);
  cancelEdit();
    } catch (err) {
      // handle error
    }
  };

  const deleteMessage = async (messageId: number) => {
    // show modal confirmation (handled by modal state)
    setPendingDeleteId(messageId);
  };

  const confirmDelete = async () => {
    const messageId = pendingDeleteId;
    if (!messageId) return;
    try {
      await apiClient.delete(`/projects/${projectId}/chat/${messageId}`);
      setMessages((prev) => prev.filter(m => m.MessageID !== messageId));
    } catch (err) {
      console.error('Failed to delete message', err);
      alert('Failed to delete message');
    } finally {
      setPendingDeleteId(null);
    }
  };

  const cancelDelete = () => setPendingDeleteId(null);

  if (forbidden) return null;

  return (
    <div className="border rounded-md p-3 space-y-3">
      <ConfirmModal
        isOpen={!!pendingDeleteId}
        title="Delete Message"
        message="Are you sure you want to delete this message?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
      <div className="h-56 overflow-y-auto space-y-2">
        {messages.map((m) => (
          <div key={m.MessageID} className="text-sm flex flex-col gap-1 border-b pb-2">
            <div>
              <span className="font-medium mr-1">{m.Username}</span>: 
              {editingId === m.MessageID ? (
                <span>
                  <input value={editingText} onChange={(e) => setEditingText(e.target.value)} className="border rounded px-1" />
                  <button onClick={saveEdit} className="ml-2">Save</button>
                  <button onClick={cancelEdit} className="ml-1">Cancel</button>
                </span>
              ) : (
                <span>{m.message}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* show edit button only for sender */}
              {user && Number(user.id) === m.UserID && editingId !== m.MessageID && (
                <button onClick={() => startEdit(m)} className="text-xs text-blue-600">Edit</button>
              )}
              {/* show delete for sender or project lead - backend enforces, frontend shows when user is author or project lead (we only know current user id here) */}
              {user && (Number(user.id) === m.UserID || Number(user.id) === projectLeadId) && (
                <button onClick={() => deleteMessage(m.MessageID)} className="text-xs text-red-600">Delete</button>
              )}
            </div>
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <div>
                {m.CreatedAt ? new Date(m.CreatedAt).toLocaleString() : ''}
                {m.UpdatedAt && (` • Edited: ${new Date(m.UpdatedAt).toLocaleString()}`)}
              </div>
              <div className="text-green-600">{savedMessageId === m.MessageID ? 'Saved' : ''}</div>
            </div>
          </div>
        ))}
        {messages.length === 0 && <div className="text-sm text-muted-foreground">No messages yet</div>}
      </div>
      <div className="flex gap-2 items-center">
        <div style={{ position: 'relative' }}>
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            onKeyDown={(e) => {
              if (e.key === 'Enter') send();
            }}
          />
          {showEmoji && (
            <div style={{ position: 'absolute', bottom: '48px', right: 0, zIndex: 50, background: '#fff', border: '1px solid #eee', padding: 8, borderRadius: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 28px)', gap: 6 }}>
                {EMOJIS.map(e => (
                  <button key={e} onClick={() => onInlineEmojiClick(e)} style={{ fontSize: 18, background: 'transparent', border: 'none', cursor: 'pointer' }} aria-label={`emoji-${e}`}>
                    {e}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <button onClick={() => setShowEmoji(s => !s)} className="btn">🙂</button>
        <Button onClick={send} disabled={loading || !text.trim()}>
          Send
        </Button>
      </div>
    </div>
  );
};

export default ProjectChat;


