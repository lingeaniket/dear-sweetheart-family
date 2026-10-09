'use client';
import { useState, useEffect } from 'react';
import { Family } from '@/lib/types';
import { FiX, FiCheck, FiEdit2, FiTrash2, FiAlertTriangle } from 'react-icons/fi';

interface FamilyEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  family: Family | null;
  onSaved: (family: Family) => void;
  onDeleted?: (familyId: string) => void;
}

const PRESET_COLORS = [
  { name: 'Rose', color: '#f43f5e' },
  { name: 'Sky', color: '#0284c7' },
  { name: 'Emerald', color: '#10b981' },
  { name: 'Amber', color: '#f59e0b' },
  { name: 'Violet', color: '#8b5cf6' },
  { name: 'Pink', color: '#ec4899' },
  { name: 'Teal', color: '#14b8a6' },
  { name: 'Indigo', color: '#6366f1' },
];

export default function FamilyEditModal({
  isOpen,
  onClose,
  family,
  onSaved,
  onDeleted,
}: FamilyEditModalProps) {
  const [name, setName] = useState('');
  const [motto, setMotto] = useState('');
  const [description, setDescription] = useState('');
  const [origin, setOrigin] = useState('');
  const [establishedYear, setEstablishedYear] = useState<number | ''>('');
  const [badgeColor, setBadgeColor] = useState('#f43f5e');
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (family) {
      setName(family.name || '');
      setMotto(family.motto || '');
      setDescription(family.description || '');
      setOrigin(family.origin || '');
      setEstablishedYear(family.establishedYear || '');
      setBadgeColor(family.badgeColor || '#f43f5e');
      setError('');
      setConfirmDelete(false);
    }
  }, [family, isOpen]);

  if (!isOpen || !family) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a Family Name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/families/${family.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          motto: motto.trim(),
          description: description.trim(),
          origin: origin.trim(),
          establishedYear: establishedYear ? Number(establishedYear) : undefined,
          badgeColor,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update family');
      }

      onSaved(data.family);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error updating family');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setDeleting(true);
    setError('');

    try {
      const res = await fetch(`/api/families/${family.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete family');
      }

      if (onDeleted) {
        onDeleted(family.id);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error deleting family');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(10px)',
        zIndex: 130,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        className="glassmorphism"
        style={{
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '2rem',
          background: '#0d1523',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.7)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: badgeColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                boxShadow: `0 0 12px ${badgeColor}66`,
              }}
            >
              <FiEdit2 style={{ fontSize: '1.1rem' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', margin: 0 }}>Edit Family Details</h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Update lineage title, heritage origin, badge color, and values
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary"
            style={{ padding: '0.4rem', borderRadius: '50%', width: '32px', height: '32px' }}
            title="Close"
          >
            <FiX />
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#fca5a5',
              fontSize: '0.85rem',
              marginBottom: '1rem',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              Family / Heritage Name *
            </label>
            <input
              type="text"
              required
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. The Kulkarni Heritage / कुलकर्णी घराणे"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Hometown / Origin Place
              </label>
              <input
                type="text"
                className="form-input"
                value={origin}
                onChange={e => setOrigin(e.target.value)}
                placeholder="e.g. Pune, Maharashtra"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Established / Ancestral Year
              </label>
              <input
                type="number"
                className="form-input"
                value={establishedYear}
                onChange={e => setEstablishedYear(e.target.value ? Number(e.target.value) : '')}
                placeholder="e.g. 1948"
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              Family Motto / Core Values
            </label>
            <input
              type="text"
              className="form-input"
              value={motto}
              onChange={e => setMotto(e.target.value)}
              placeholder="e.g. Rooted in Love, Growing in Wisdom"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              Brief Description / History
            </label>
            <textarea
              className="form-input"
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="A brief history or background of the family tree lineage..."
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
              Badge & Theme Color
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {PRESET_COLORS.map(c => (
                <button
                  key={c.color}
                  type="button"
                  onClick={() => setBadgeColor(c.color)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: c.color,
                    border: badgeColor === c.color ? '3px solid white' : '2px solid transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: badgeColor === c.color ? `0 0 10px ${c.color}` : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                  title={c.name}
                >
                  {badgeColor === c.color && <FiCheck style={{ color: 'white', fontSize: '0.85rem' }} />}
                </button>
              ))}
              <input
                type="color"
                value={badgeColor}
                onChange={e => setBadgeColor(e.target.value)}
                style={{
                  width: '32px',
                  height: '32px',
                  border: 'none',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  background: 'transparent',
                }}
                title="Custom color"
              />
            </div>
          </div>

          {/* Delete Danger Section */}
          <div
            style={{
              marginTop: '0.5rem',
              padding: '0.85rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#f87171', fontSize: '0.85rem', fontWeight: 600 }}>
                <FiAlertTriangle /> Delete Family
              </div>
              <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Permanently removes {family.name} and all {family.members.length} members.
              </p>
            </div>

            {confirmDelete ? (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '20px',
                    background: '#dc2626',
                    color: 'white',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <FiTrash2 /> {deleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                style={{
                  padding: '0.4rem 0.75rem',
                  borderRadius: '20px',
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#fca5a5',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'all 0.2s ease',
                }}
              >
                <FiTrash2 /> Delete
              </button>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-rose">
              {loading ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
