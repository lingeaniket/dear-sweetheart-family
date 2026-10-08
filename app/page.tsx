'use client';
import { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Family, FamilyMember, AuthUser } from '@/lib/types';
import FamilyTreeCanvas from './components/FamilyTreeCanvas';
import MemberDetailView from './components/MemberDetailView';
import MemberEditModal from './components/MemberEditModal';
import FamilyCreateModal from './components/FamilyCreateModal';
import IntroLogoModal from './components/IntroLogoModal';
import {
  FiUsers,
  FiDownload,
  FiPlus,
  FiRefreshCw,
  FiInfo,
  FiCompass,
  FiCalendar,
  FiHeart,
  FiCheck,
} from 'react-icons/fi';

export default function HomePage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [createFamilyModalOpen, setCreateFamilyModalOpen] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<FamilyMember | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [introModalOpen, setIntroModalOpen] = useState(false);

  // Check first-time page load to show Dear Sweetheart Announcement Modal
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem('dear_sweetheart_intro_seen');
      if (!seen) {
        setIntroModalOpen(true);
      }
    } catch {
      setIntroModalOpen(true);
    }
  }, []);

  const handleCloseIntroModal = () => {
    setIntroModalOpen(false);
    try {
      sessionStorage.setItem('dear_sweetheart_intro_seen', 'true');
    } catch {}
  };

  // Load families and auth status
  const loadData = async () => {
    try {
      setLoading(true);
      const [famRes, authRes] = await Promise.all([
        fetch('/api/families'),
        fetch('/api/auth/me'),
      ]);

      const famData = await famRes.json();
      const authData = await authRes.json();

      if (famData.success && famData.families.length > 0) {
        setFamilies(famData.families);
        if (!selectedFamilyId || !famData.families.some((f: Family) => f.id === selectedFamilyId)) {
          setSelectedFamilyId(famData.families[0].id);
        }
      }

      if (authData.authenticated && authData.user) {
        setCurrentUser(authData.user);
      } else {
        setCurrentUser(null);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeFamily = families.find(f => f.id === selectedFamilyId) || families[0];

  // Requirement 1: Resolve selected member across all families pool so any member's details can be shown without switching family tree
  const allMembers = useMemo(() => families.flatMap(f => f.members), [families]);

  const selectedMember = useMemo(() => {
    if (!selectedMemberId) return null;
    return allMembers.find(m => m.id === selectedMemberId) || null;
  }, [allMembers, selectedMemberId]);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Export current active family to XLSX
  const exportToExcel = () => {
    if (!activeFamily) return;

    const rows = activeFamily.members.map(m => ({
      id: m.id,
      family_name: activeFamily.name,
      first_name: m.firstName,
      last_name: m.lastName,
      marathi_name: m.marathiName || '',
      maiden_name: m.maidenName || '',
      gender: m.gender,
      generation: m.generation,
      is_adopted: m.isAdopted ? 'yes' : 'no',
      birth_date: m.birthDate || '',
      birth_place: m.birthPlace || '',
      marriage_date: m.marriageDate || '',
      marriage_place: m.marriagePlace || '',
      death_date: m.deathDate || '',
      death_place: m.deathPlace || '',
      spouse_id: m.spouseId || '',
      father_id: m.fatherId || '',
      mother_id: m.motherId || '',
      occupation: m.occupation || '',
      phone: m.phone || '',
      email: m.email || '',
      bio: m.bio || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, activeFamily.name.slice(0, 31));

    XLSX.writeFile(workbook, `${activeFamily.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_tree.xlsx`);
    showToast(`Exported "${activeFamily.name}" to Excel successfully!`);
  };

  // Reset all to defaults
  const handleResetDefaults = async () => {
    if (!confirm('Reset all families back to the original 5 default families?')) return;
    try {
      const res = await fetch('/api/families', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      const data = await res.json();
      if (data.success) {
        setFamilies(data.families);
        setSelectedFamilyId(data.families[0].id);
        setSelectedMemberId(null);
        showToast('Reset to default 5 families successfully!');
      } else {
        alert(data.error || 'Failed to reset. Are you logged in as Admin?');
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Save Member (Add or Edit)
  const handleSaveMember = async (memberData: Partial<FamilyMember>) => {
    if (!activeFamily) return;

    if (memberToEdit) {
      // Update (respect native familyId if member is from another family)
      const targetFamilyId = memberToEdit.familyId || activeFamily.id;
      const res = await fetch(`/api/families/${targetFamilyId}/members/${memberToEdit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Update local state in corresponding family
      setFamilies(prev =>
        prev.map(f => {
          if (f.id !== targetFamilyId) return f;
          return {
            ...f,
            members: f.members.map(m => (m.id === memberToEdit.id ? { ...m, ...data.member } : m)),
          };
        })
      );
      showToast(`Updated ${memberData.firstName} successfully!`);
    } else {
      // Add new
      const res = await fetch(`/api/families/${activeFamily.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Update local state
      setFamilies(prev =>
        prev.map(f => {
          if (f.id !== activeFamily.id) return f;
          return {
            ...f,
            members: [...f.members, data.member],
          };
        })
      );
      setSelectedMemberId(data.member.id);
      showToast(`Added ${memberData.firstName} to the family!`);
    }
  };

  // Delete Member
  const handleDeleteMember = async (memberId: string) => {
    if (!activeFamily) return;

    const memberToDelete = allMembers.find(m => m.id === memberId);
    const targetFamilyId = memberToDelete?.familyId || activeFamily.id;

    const res = await fetch(`/api/families/${targetFamilyId}/members/${memberId}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    setFamilies(prev =>
      prev.map(f => {
        if (f.id !== targetFamilyId) return f;
        return {
          ...f,
          members: f.members.filter(m => m.id !== memberId),
        };
      })
    );

    if (selectedMemberId === memberId) {
      setSelectedMemberId(null);
    }
    showToast('Member deleted successfully.');
  };

  if (loading && families.length === 0) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="brand-icon" style={{ margin: '0 auto 1rem auto' }}>
            <FiHeart />
          </div>
          <h2>Loading Family Trees...</h2>
        </div>
      </div>
    );
  }

  const maleCount = activeFamily ? activeFamily.members.filter(m => m.gender === 'male').length : 0;
  const femaleCount = activeFamily ? activeFamily.members.filter(m => m.gender === 'female').length : 0;
  const generationsCount = activeFamily
    ? Math.max(...activeFamily.members.map(m => m.generation || 1), 1)
    : 1;

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem 1.5rem 4rem 1.5rem' }}>
      {/* Toast Notification */}
      {notification && (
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
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
            zIndex: 120,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <FiCheck /> {notification}
        </div>
      )}

      {/* Hero Header */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.35rem 1rem',
              borderRadius: '30px',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: 'var(--accent-gold)',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <FiCompass /> Heritage & Kinship Archive
          </div>
          <button
            type="button"
            onClick={() => setIntroModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.35rem 0.95rem',
              borderRadius: '30px',
              background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.18), rgba(244, 63, 94, 0.12))',
              border: '1px solid rgba(236, 72, 153, 0.38)',
              color: '#fbcfe8',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            title="View Release Announcement: Written by Aniket Arun Linge, Releasing on 14th Feb, 2027"
          >
            <FiHeart style={{ color: '#fb7185' }} /> Releasing on 14th Feb, 2027
          </button>
        </div>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
          Dear <span className="text-gradient-romance">Sweetheart</span> Family Tree
        </h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '650px', margin: '0 auto', fontSize: '1rem' }}>
          Explore vibrant multi-generational family genealogies. Select a family below to view the interactive tree
          with custom color-coded lineage for men and women.
        </p>
      </div>

      {/* REQUIREMENT 4: Family Selection Pills */}
      <div style={{ marginBottom: '2rem' }}>
        <div
          style={{
            fontSize: '0.82rem',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--text-secondary)',
            fontWeight: 700,
            marginBottom: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>Select A Family To View:</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)' }}>
              ({families.length} Families Available)
            </span>
          </div>
          {currentUser && (
            <button
              onClick={() => setCreateFamilyModalOpen(true)}
              className="btn btn-secondary"
              style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem', gap: '0.35rem' }}
            >
              <FiPlus /> Add New Family
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '1rem',
          }}
        >
          {families.map(fam => {
            const isSelected = fam.id === activeFamily?.id;
            const famMales = fam.members.filter(m => m.gender === 'male').length;
            const famFemales = fam.members.filter(m => m.gender === 'female').length;

            return (
              <div
                key={fam.id}
                onClick={() => {
                  setSelectedFamilyId(fam.id);
                  setSelectedMemberId(null);
                }}
                className="glassmorphism-card"
                style={{
                  padding: '1.1rem',
                  cursor: 'pointer',
                  borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-color)',
                  background: isSelected
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(15, 23, 42, 0.85))'
                    : 'rgba(15, 23, 42, 0.65)',
                  boxShadow: isSelected ? '0 0 25px rgba(245, 158, 11, 0.25)' : undefined,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {isSelected && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '0',
                      left: '0',
                      right: '0',
                      height: '3px',
                      background: 'linear-gradient(90deg, #f59e0b, #ec4899)',
                    }}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: fam.badgeColor || '#ec4899',
                    }}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {fam.origin || 'Heritage'}
                  </span>
                </div>

                <h3
                  style={{
                    fontSize: '1.05rem',
                    marginBottom: '0.35rem',
                    color: isSelected ? '#fef08a' : 'var(--text-primary)',
                  }}
                >
                  {fam.name}
                </h3>

                <p
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginBottom: '0.75rem',
                    fontStyle: 'italic',
                  }}
                >
                  &quot;{fam.motto || fam.description}&quot;
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{fam.members.length} Members</span>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <span style={{ color: 'var(--male-primary)' }}>♂ {famMales}</span>
                    <span style={{ color: 'var(--female-primary)' }}>♀ {famFemales}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Family Header Banner & Legend */}
      {activeFamily && (
        <div
          className="glassmorphism"
          style={{
            padding: '1.5rem',
            marginBottom: '1.75rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.3rem' }}>
              <h2 style={{ fontSize: '1.6rem' }}>{activeFamily.name}</h2>
              {activeFamily.establishedYear && (
                <span
                  style={{
                    fontSize: '0.78rem',
                    background: 'rgba(255, 255, 255, 0.08)',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '12px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Est. {activeFamily.establishedYear}
                </span>
              )}
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '600px' }}>
              {activeFamily.description}
            </p>

            {/* Quick Metrics */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginTop: '0.75rem', fontSize: '0.85rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FiUsers style={{ color: 'var(--accent-gold)' }} />
                <strong>{activeFamily.members.length}</strong> Total Members
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--male-primary)' }}>
                <strong>{maleCount}</strong> Men (Blue Tint)
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--female-primary)' }}>
                <strong>{femaleCount}</strong> Women (Rose Tint)
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                <strong>{generationsCount}</strong> Generations
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              onClick={exportToExcel}
              className="btn btn-secondary"
              title="Download entire family tree as Excel (.xlsx)"
            >
              <FiDownload /> Export Tree (.xlsx)
            </button>

            {currentUser ? (
              <button
                onClick={() => {
                  setMemberToEdit(null);
                  setEditModalOpen(true);
                }}
                className="btn btn-rose"
              >
                <FiPlus /> Add Member
              </button>
            ) : (
              <button
                onClick={handleResetDefaults}
                className="btn btn-secondary"
                style={{ fontSize: '0.82rem', padding: '0.5rem 0.85rem' }}
                title="Reset families to default sample trees"
              >
                <FiRefreshCw /> Reset Defaults
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Family Tree Visualization */}
      {activeFamily ? (
        <FamilyTreeCanvas
          family={activeFamily}
          allFamilies={families}
          selectedMemberId={selectedMemberId}
          onSelectMember={id => setSelectedMemberId(id)}
          onSwitchFamily={(famId, memId) => {
            setSelectedFamilyId(famId);
            if (memId) setSelectedMemberId(memId);
          }}
          onAddMemberClick={
            currentUser
              ? () => {
                  setMemberToEdit(null);
                  setEditModalOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No family selected.</h3>
        </div>
      )}

      {/* Responsive Member Detail View (Sidebar on laptop, Popup modal on mobile) */}
      {selectedMember && (
        <MemberDetailView
          member={selectedMember}
          family={activeFamily}
          allFamilies={families}
          onClose={() => setSelectedMemberId(null)}
          onSelectMember={id => setSelectedMemberId(id)}
          onSwitchFamily={(famId, memId) => {
            setSelectedFamilyId(famId);
            if (memId) setSelectedMemberId(memId);
          }}
          currentUser={currentUser}
          onEditMember={m => {
            setMemberToEdit(m);
            setEditModalOpen(true);
          }}
        />
      )}

      {/* Admin Member Edit Modal */}
      {activeFamily && (
        <MemberEditModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setMemberToEdit(null);
          }}
          member={memberToEdit}
          family={families.find(f => f.id === memberToEdit?.familyId) || activeFamily}
          allFamilies={families}
          onSave={handleSaveMember}
          onDelete={handleDeleteMember}
        />
      )}

      {/* Admin Family Create Modal */}
      <FamilyCreateModal
        isOpen={createFamilyModalOpen}
        onClose={() => setCreateFamilyModalOpen(false)}
        onCreated={newFamily => {
          setFamilies(prev => [...prev, newFamily]);
          setSelectedFamilyId(newFamily.id);
          showToast(`Family "${newFamily.name}" created successfully!`);
        }}
      />

      {/* First-Time Page Load Dear Sweetheart Announcement Modal */}
      <IntroLogoModal
        isOpen={introModalOpen}
        onClose={handleCloseIntroModal}
      />
    </div>
  );
}
