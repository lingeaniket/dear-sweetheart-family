'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Family, FamilyMember, AuthUser, getKinshipInFamily } from '@/lib/types';
import MemberEditModal from '../components/MemberEditModal';
import FamilyCreateModal from '../components/FamilyCreateModal';
import FamilyEditModal from '../components/FamilyEditModal';
import {
  FiUsers,
  FiPlus,
  FiEdit,
  FiEdit2,
  FiTrash2,
  FiSearch,
  FiCheckCircle,
  FiLock,
  FiArrowLeft,
  FiFilter,
  FiVolume2,
  FiMapPin,
  FiHome,
} from 'react-icons/fi';
import { speakMarathi } from '@/lib/speech';

export default function ManagePage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [genFilter, setGenFilter] = useState<number | 'all'>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [createFamilyModalOpen, setCreateFamilyModalOpen] = useState(false);
  const [editFamilyModalOpen, setEditFamilyModalOpen] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<FamilyMember | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const router = useRouter();

  const loadData = async () => {
    try {
      setLoading(true);
      const [fRes, aRes] = await Promise.all([
        fetch('/api/families'),
        fetch('/api/auth/me'),
      ]);

      const fData = await fRes.json();
      const aData = await aRes.json();

      if (fData.families && fData.families.length > 0) {
        setFamilies(fData.families);
        if (!selectedFamilyId) {
          setSelectedFamilyId(fData.families[0].id);
        }
      }

      if (aData.authenticated && aData.user) {
        setCurrentUser(aData.user);
      } else {
        setCurrentUser(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeFamily = families.find(f => f.id === selectedFamilyId) || families[0];

  const filteredMembers = (activeFamily?.members || []).filter(m => {
    if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
    if (genFilter !== 'all' && m.generation !== genFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const name = `${m.firstName} ${m.lastName} ${m.maidenName || ''} ${m.occupation || ''}`.toLowerCase();
      return name.includes(q);
    }
    return true;
  });

  const showToast = (txt: string) => {
    setMessage(txt);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSaveMember = async (memberData: Partial<FamilyMember>) => {
    if (!activeFamily) return;

    if (memberToEdit) {
      const res = await fetch(`/api/families/${activeFamily.id}/members/${memberToEdit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setFamilies(prev =>
        prev.map(f => {
          if (f.id !== activeFamily.id) return f;
          return {
            ...f,
            members: f.members.map(m => (m.id === memberToEdit.id ? { ...m, ...data.member } : m)),
          };
        })
      );
      showToast(`Updated ${memberData.firstName} successfully.`);
    } else {
      const res = await fetch(`/api/families/${activeFamily.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setFamilies(prev =>
        prev.map(f => {
          if (f.id !== activeFamily.id) return f;
          return {
            ...f,
            members: [...f.members, data.member],
          };
        })
      );
      showToast(`Added ${memberData.firstName} to the family.`);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    if (!activeFamily) return;

    const res = await fetch(`/api/families/${activeFamily.id}/members/${memberId}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    setFamilies(prev =>
      prev.map(f => {
        if (f.id !== activeFamily.id) return f;
        return {
          ...f,
          members: f.members.filter(m => m.id !== memberId),
        };
      })
    );
    showToast('Member removed successfully.');
  };

  if (loading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h3>Loading member database...</h3>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div style={{ maxWidth: '500px', margin: '4rem auto', textAlign: 'center', padding: '2rem' }}>
        <div className="glassmorphism" style={{ padding: '2.5rem' }}>
          <FiLock style={{ fontSize: '3rem', color: '#fb7185', marginBottom: '1rem' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>Administrator Login Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.92rem' }}>
            Please sign in to add, edit, or delete family members.
          </p>
          <Link href="/login" className="btn btn-rose" style={{ width: '100%' }}>
            Go to Admin Login Page
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem 1.5rem 5rem 1.5rem' }}>
      {/* Toast */}
      {message && (
        <div
          style={{
            position: 'fixed',
            top: '80px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: 'white',
            padding: '0.65rem 1.5rem',
            borderRadius: '30px',
            fontSize: '0.9rem',
            fontWeight: 600,
            zIndex: 120,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <FiCheckCircle /> {message}
        </div>
      )}

      {/* Header and Back Link */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: 'var(--text-secondary)',
              fontSize: '0.85rem',
              marginBottom: '0.5rem',
            }}
          >
            <FiArrowLeft /> Back to Interactive Tree
          </Link>
          <h1 style={{ fontSize: '2.2rem' }}>
            Manage <span className="text-gradient-romance">Family Members</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Add, update, or remove family members across multi-generational lineages.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setCreateFamilyModalOpen(true)}
            className="btn btn-secondary"
            style={{ padding: '0.75rem 1.15rem', fontSize: '0.92rem', gap: '0.45rem' }}
          >
            <FiUsers /> Add New Family
          </button>
          <button
            onClick={() => {
              setMemberToEdit(null);
              setEditModalOpen(true);
            }}
            className="btn btn-rose"
            style={{ padding: '0.75rem 1.35rem', fontSize: '0.95rem', gap: '0.45rem' }}
          >
            <FiPlus /> Add New Member
          </button>
        </div>
      </div>

      {/* Family Select Tabs & Controls */}
      <div
        className="glassmorphism"
        style={{
          padding: '1.25rem',
          marginBottom: '2rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Family dropdown and Add Family Shortcut */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Active Family:
          </span>
          <select
            className="form-input"
            value={selectedFamilyId}
            onChange={e => setSelectedFamilyId(e.target.value)}
            style={{ width: 'auto', minWidth: '240px' }}
          >
            {families.map(f => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.members.length} members)
              </option>
            ))}
          </select>
          <button
            onClick={() => setCreateFamilyModalOpen(true)}
            className="btn btn-secondary"
            style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', gap: '0.35rem' }}
            title="Create a new family lineage"
          >
            <FiPlus /> New Family
          </button>
          {activeFamily && (
            <button
              onClick={() => setEditFamilyModalOpen(true)}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', gap: '0.35rem' }}
              title={`Edit ${activeFamily.name} details`}
            >
              <FiEdit2 /> Edit Family
            </button>
          )}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          {/* Search */}
          <div style={{ position: 'relative', width: '220px' }}>
            <FiSearch
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-secondary)',
              }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Filter by name..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.2rem', padding: '0.5rem 0.5rem 0.5rem 2.2rem', fontSize: '0.85rem' }}
            />
          </div>

          {/* Gender */}
          <select
            className="form-input"
            value={genderFilter}
            onChange={e => setGenderFilter(e.target.value as any)}
            style={{ width: 'auto', fontSize: '0.85rem' }}
          >
            <option value="all">All Genders</option>
            <option value="male">♂ Men only</option>
            <option value="female">♀ Women only</option>
          </select>

          {/* Gen */}
          <select
            className="form-input"
            value={genFilter}
            onChange={e => setGenFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            style={{ width: 'auto', fontSize: '0.85rem' }}
          >
            <option value="all">All Generations</option>
            <option value={1}>Generation 1 (Elders)</option>
            <option value={2}>Generation 2</option>
            <option value={3}>Generation 3</option>
            <option value={4}>Generation 4</option>
            <option value={5}>Generation 5</option>
            <option value={6}>Generation 6</option>
          </select>
        </div>
      </div>

      {/* Members Table */}
      <div className="glassmorphism" style={{ padding: '1.5rem', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              <th style={{ padding: '0.75rem' }}>Member</th>
              <th style={{ padding: '0.75rem' }}>Gender</th>
              <th style={{ padding: '0.75rem' }}>Gen</th>
              <th style={{ padding: '0.75rem' }}>Birth Date</th>
              <th style={{ padding: '0.75rem' }}>Living Status</th>
              <th style={{ padding: '0.75rem' }}>Profession</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No members matched the filter criteria.
                </td>
              </tr>
            ) : (
              filteredMembers.map((m, idx) => {
                const isMale = m.gender === 'male';
                const isFemale = m.gender === 'female';

                return (
                  <tr
                    key={m.id}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      background: idx % 2 === 0 ? 'rgba(255, 255, 255, 0.015)' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '0.85rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                            {m.firstName} {m.lastName}
                          </span>
                          {m.maidenName && (
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              (née {m.maidenName})
                            </span>
                          )}
                        </div>

                        {/* Maiden / Natal details if available */}
                        {(m.maidenSurname || m.maidenName) && (
                          <div style={{ fontSize: '0.74rem', color: '#f472b6', fontWeight: 600 }}>
                            माहेर: {m.maidenFatherName ? `${m.maidenFatherName} ` : ''}{m.maidenSurname || m.maidenName}
                          </div>
                        )}

                        {/* Spouse information (including cross-family partner) */}
                        {m.spouseId && (() => {
                          let spouse = activeFamily.members.find(sm => sm.id === m.spouseId);
                          let spouseFam = activeFamily;
                          if (!spouse) {
                            for (const f of families) {
                              const sf = f.members.find(sm => sm.id === m.spouseId);
                              if (sf) { spouse = sf; spouseFam = f; break; }
                            }
                          }
                          if (spouse) {
                            const isCross = spouseFam.id !== activeFamily.id;
                            return (
                              <div style={{ fontSize: '0.72rem', color: isCross ? '#38bdf8' : '#fb7185', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                <span>💍 {spouse.firstName} {spouse.lastName}</span>
                                {isCross && (
                                  <span style={{ fontSize: '0.66rem', padding: '0.1rem 0.35rem', borderRadius: '6px', background: 'rgba(56, 189, 248, 0.2)' }}>
                                    {spouseFam.name}
                                  </span>
                                )}
                              </div>
                            );
                          }
                          return null;
                        })()}

                        {/* Marathi Name + Speaker button */}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span
                            style={{
                              fontSize: '0.86rem',
                              fontWeight: 600,
                              color: '#fef08a',
                              fontFamily: "'Noto Sans Devanagari', 'Mukta', sans-serif",
                            }}
                          >
                            {m.marathiName || `${m.firstName} ${m.lastName}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakMarathi(m.marathiName || `${m.firstName} ${m.lastName}`)}
                            title="मराठीत नाव ऐका (Hear Marathi Voice Pronunciation)"
                            style={{
                              background: 'rgba(245, 158, 11, 0.2)',
                              border: '1px solid rgba(245, 158, 11, 0.4)',
                              color: '#fef08a',
                              borderRadius: '50%',
                              width: '22px',
                              height: '22px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              fontSize: '0.75rem',
                            }}
                          >
                            <FiVolume2 />
                          </button>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <span
                          className={isMale ? 'gender-badge-male' : isFemale ? 'gender-badge-female' : ''}
                          style={{
                            padding: '0.2rem 0.55rem',
                            borderRadius: '10px',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                          }}
                        >
                          {isMale ? '♂ Male' : isFemale ? '♀ Female' : 'Other'}
                        </span>
                        {/* Kinship / Lineage badge */}
                        {(() => {
                          const kin = getKinshipInFamily(m, activeFamily.id, families);
                          if (kin === 'founder') {
                            return (
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.2)', color: '#fef08a' }}>
                                👑 Gen 1 Elder
                              </span>
                            );
                          }
                          if (kin === 'adopted') {
                            return (
                              <span className="adopted-badge" style={{ padding: '0.15rem 0.45rem', fontSize: '0.68rem' }}>
                                🌿 Adopted
                              </span>
                            );
                          }
                          if (kin === 'blood') {
                            return (
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: '8px', background: 'rgba(56, 189, 248, 0.15)', color: '#7dd3fc' }}>
                                🧬 Blood
                              </span>
                            );
                          }
                          if (kin === 'in-law') {
                            return (
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: '8px', background: 'rgba(244, 63, 94, 0.2)', color: '#f472b6', fontWeight: 600 }}>
                                💍 In-Law
                              </span>
                            );
                          }
                          if (kin === 'spouse') {
                            return (
                              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: '8px', background: 'rgba(244, 63, 94, 0.15)', color: '#fbcfe8' }}>
                                💍 Spouse
                              </span>
                            );
                          }
                          return (
                            <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.45rem', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5' }}>
                              ⚠️ Unlinked
                            </span>
                          );
                        })()}
                      </div>
                    </td>

                    <td style={{ padding: '0.85rem', fontWeight: 600 }}>
                      Gen {m.generation}
                    </td>

                    <td style={{ padding: '0.85rem', color: 'var(--text-secondary)' }}>
                      {m.birthDate || 'Unknown'}
                    </td>

                    <td style={{ padding: '0.85rem' }}>
                      <span
                        style={{
                          color: m.isLiving ? '#34d399' : 'var(--text-muted)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.82rem',
                        }}
                      >
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: m.isLiving ? '#10b981' : '#64748b',
                          }}
                        />
                        {m.isLiving ? 'Living' : 'Deceased'}
                      </span>
                    </td>

                    <td style={{ padding: '0.85rem', color: 'var(--text-secondary)' }}>
                      {m.occupation || '-'}
                    </td>

                    <td style={{ padding: '0.85rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => {
                            setMemberToEdit(m);
                            setEditModalOpen(true);
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                          title="Edit member"
                        >
                          <FiEdit /> Edit
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete ${m.firstName} ${m.lastName}?`)) {
                              handleDeleteMember(m.id);
                            }
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', color: '#fb7185', fontSize: '0.8rem' }}
                          title="Delete member"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Member Edit Modal */}
      {activeFamily && (
        <MemberEditModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setMemberToEdit(null);
          }}
          member={memberToEdit}
          family={activeFamily}
          allFamilies={families}
          onSave={handleSaveMember}
          onDelete={handleDeleteMember}
        />
      )}

      {/* Family Create Modal */}
      <FamilyCreateModal
        isOpen={createFamilyModalOpen}
        onClose={() => setCreateFamilyModalOpen(false)}
        onCreated={newFamily => {
          setFamilies(prev => [...prev, newFamily]);
          setSelectedFamilyId(newFamily.id);
          showToast(`Family "${newFamily.name}" created successfully!`);
        }}
      />

      {/* Family Edit Modal */}
      {activeFamily && (
        <FamilyEditModal
          isOpen={editFamilyModalOpen}
          onClose={() => setEditFamilyModalOpen(false)}
          family={activeFamily}
          onSaved={updatedFamily => {
            setFamilies(prev => prev.map(f => (f.id === updatedFamily.id ? { ...f, ...updatedFamily } : f)));
            showToast(`Family "${updatedFamily.name}" updated successfully!`);
          }}
          onDeleted={familyId => {
            setFamilies(prev => prev.filter(f => f.id !== familyId));
            const remaining = families.filter(f => f.id !== familyId);
            setSelectedFamilyId(remaining[0]?.id || '');
            showToast('Family deleted successfully.');
          }}
        />
      )}
    </div>
  );
}
