'use client';
import { useState } from 'react';
import { Family } from '@/lib/types';
import { FiX, FiCheck, FiUsers } from 'react-icons/fi';

interface FamilyCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (family: Family) => void;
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

export default function FamilyCreateModal({ isOpen, onClose, onCreated }: FamilyCreateModalProps) {
  const [name, setName] = useState('');
  const [motto, setMotto] = useState('');
  const [description, setDescription] = useState('');
  const [origin, setOrigin] = useState('');
  const [establishedYear, setEstablishedYear] = useState<number | ''>(new Date().getFullYear());
  const [badgeColor, setBadgeColor] = useState('#f43f5e');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a Family Name (e.g. "The Kulkarni Heritage")');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/families', {
        method: 'POST',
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
        throw new Error(data.error || 'Failed to create family');
      }

      // Reset form
      setName('');
      setMotto('');
      setDescription('');
      setOrigin('');
      onCreated(data.family);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error creating family');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(10px)',
        zIndex: 120,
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
        }}
        onClick={e => e.stopPropagation()}
      >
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
              }}
            >
              <FiUsers style={{ fontSize: '1.2rem' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', margin: 0 }}>Add New Family Tree</h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Create a distinct family lineage with dedicated tree & members table
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary"
            style={{ padding: '0.4rem', borderRadius: '50%', width: '32px', height: '32px' }}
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

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-rose">
              {loading ? 'Creating Family...' : 'Create Family Tree'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
