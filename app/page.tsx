'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Family, FamilyMember, AuthUser } from '@/lib/types';
import FamilyTreeCanvas from './components/FamilyTreeCanvas';
import MemberDetailView from './components/MemberDetailView';
import MemberEditModal from './components/MemberEditModal';
import FamilyCreateModal from './components/FamilyCreateModal';
import FamilyEditModal from './components/FamilyEditModal';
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
  FiEdit2,
  FiSearch,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiChevronUp,
  FiGrid,
  FiSliders,
  FiArrowDown,
} from 'react-icons/fi';

export default function HomePage() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [createFamilyModalOpen, setCreateFamilyModalOpen] = useState(false);
  const [editFamilyModalOpen, setEditFamilyModalOpen] = useState(false);
  const [familyToEdit, setFamilyToEdit] = useState<Family | null>(null);
  const [memberToEdit, setMemberToEdit] = useState<FamilyMember | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Management controls for 50+ family tiles
  const [familySearch, setFamilySearch] = useState('');
  const [familyViewMode, setFamilyViewMode] = useState<'strip' | 'grid'>('strip');
  const [tilesCollapsed, setTilesCollapsed] = useState(false);
  const familyStripRef = useRef<HTMLDivElement>(null);

  // Dear Sweetheart Announcement Modal - appears on first visit and every page refresh
  const [introModalOpen, setIntroModalOpen] = useState(true);

  const handleCloseIntroModal = () => {
    setIntroModalOpen(false);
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

  const scrollStrip = (offset: number) => {
    if (familyStripRef.current) {
      familyStripRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const filteredFamilies = useMemo(() => {
    if (!familySearch.trim()) return families;
    const q = familySearch.toLowerCase();
    return families.filter(
      f =>
        f.name.toLowerCase().includes(q) ||
        (f.origin && f.origin.toLowerCase().includes(q)) ||
        (f.motto && f.motto.toLowerCase().includes(q)) ||
        (f.description && f.description.toLowerCase().includes(q))
    );
  }, [families, familySearch]);

  const handleFamilySaved = (updatedFamily: Family) => {
    setFamilies(prev => prev.map(f => (f.id === updatedFamily.id ? { ...f, ...updatedFamily } : f)));
    showToast(`Family "${updatedFamily.name}" updated successfully!`);
  };

  const handleFamilyDeleted = (familyId: string) => {
    setFamilies(prev => prev.filter(f => f.id !== familyId));
    if (selectedFamilyId === familyId) {
      const remaining = families.filter(f => f.id !== familyId);
      setSelectedFamilyId(remaining[0]?.id || '');
      setSelectedMemberId(null);
    }
    showToast('Family deleted successfully.');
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

  // Only show fallback loader if intro announcement modal is not active and initial data is still loading
  if (!introModalOpen && loading && families.length === 0) {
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

      {/* REQUIREMENT 4: Family Selection & Tiles Management for 50+ Families */}
      <div style={{ marginBottom: '2rem' }}>
        {/* Top Control Bar */}
        <div className="family-management-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '0.82rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-secondary)',
                fontWeight: 700,
              }}
            >
              Select A Family:
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 600 }}>
              ({families.length} Families Available)
            </span>

            {/* Quick Direct Jump Dropdown (Instant Access to any family without scrolling) */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <select
                aria-label="Quick jump to family"
                value={selectedFamilyId}
                onChange={e => {
                  setSelectedFamilyId(e.target.value);
                  setSelectedMemberId(null);
                  document.getElementById('family-tree-canvas-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="form-input"
                style={{
                  padding: '0.3rem 0.75rem',
                  fontSize: '0.82rem',
                  borderRadius: '20px',
                  width: 'auto',
                  minWidth: '180px',
                  maxWidth: '260px',
                  background: 'rgba(15, 23, 42, 0.85)',
                  borderColor: 'rgba(245, 158, 11, 0.4)',
                }}
              >
                {families.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.members.length} members)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => document.getElementById('family-tree-canvas-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', borderRadius: '20px', gap: '0.3rem' }}
                title="Jump directly down to the interactive family tree"
              >
                <FiArrowDown /> Jump to Tree
              </button>
            </div>
          </div>

          {/* Right Action & View Toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {/* View Mode Toggle: Strip vs Grid */}
            <div style={{ display: 'inline-flex', background: 'rgba(255, 255, 255, 0.04)', borderRadius: '20px', padding: '2px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
              <button
                type="button"
                onClick={() => setFamilyViewMode('strip')}
                className={`view-mode-pill ${familyViewMode === 'strip' ? 'active' : ''}`}
                style={{ border: 'none' }}
                title="Compact single-row horizontal carousel"
              >
                <FiSliders /> Strip (Compact)
              </button>
              <button
                type="button"
                onClick={() => setFamilyViewMode('grid')}
                className={`view-mode-pill ${familyViewMode === 'grid' ? 'active' : ''}`}
                style={{ border: 'none' }}
                title="Scroll-bounded grid view"
              >
                <FiGrid /> Grid
              </button>
            </div>

            {/* Collapse/Expand Toggle */}
            <button
              type="button"
              onClick={() => setTilesCollapsed(!tilesCollapsed)}
              className="btn btn-secondary"
              style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem', borderRadius: '20px', gap: '0.35rem' }}
              title={tilesCollapsed ? 'Show family tiles' : 'Collapse family tiles to save vertical space'}
            >
              {tilesCollapsed ? <FiChevronDown /> : <FiChevronUp />}
              {tilesCollapsed ? 'Show Tiles' : 'Collapse'}
            </button>

            {currentUser && (
              <button
                onClick={() => setCreateFamilyModalOpen(true)}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem', gap: '0.35rem', borderRadius: '20px' }}
              >
                <FiPlus /> Add Family
              </button>
            )}
          </div>
        </div>

        {/* Search Bar & Tile Count (when not collapsed) */}
        {!tilesCollapsed && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
            <div className="family-search-box">
              <FiSearch style={{ position: 'absolute', left: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.9rem', pointerEvents: 'none' }} />
              <input
                type="text"
                value={familySearch}
                onChange={e => setFamilySearch(e.target.value)}
                placeholder={`Search across ${families.length} families by name or origin...`}
                className="family-search-input"
              />
              {familySearch && (
                <button
                  type="button"
                  onClick={() => setFamilySearch('')}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                  title="Clear search"
                >
                  <FiX />
                </button>
              )}
            </div>

            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Showing <strong>{filteredFamilies.length}</strong> of {families.length} families
              {familyViewMode === 'strip' && (
                <span style={{ marginLeft: '0.5rem', color: 'var(--accent-gold)' }}>
                  (Use arrows or swipe horizontally)
                </span>
              )}
            </div>
          </div>
        )}

        {/* Family Cards Rendering */}
        {!tilesCollapsed && (
          <>
            {filteredFamilies.length === 0 ? (
              <div
                className="glassmorphism"
                style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}
              >
                No families found matching &quot;{familySearch}&quot;.
                <button
                  type="button"
                  onClick={() => setFamilySearch('')}
                  style={{ marginLeft: '0.75rem', background: 'none', border: 'none', color: 'var(--accent-gold)', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Clear filter
                </button>
              </div>
            ) : familyViewMode === 'strip' ? (
              /* Strip View with smooth horizontal arrows */
              <div className="family-strip-container">
                <button
                  type="button"
                  onClick={() => scrollStrip(-340)}
                  className="family-strip-arrow-btn"
                  title="Scroll left"
                  aria-label="Scroll left"
                >
                  <FiChevronLeft />
                </button>

                <div ref={familyStripRef} className="family-strip-scroll">
                  {filteredFamilies.map(fam => {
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
                        className="glassmorphism-card family-strip-card"
                        style={{
                          padding: '1rem',
                          cursor: 'pointer',
                          borderColor: isSelected ? 'var(--accent-gold)' : 'var(--border-color)',
                          background: isSelected
                            ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.14), rgba(15, 23, 42, 0.9))'
                            : 'rgba(15, 23, 42, 0.7)',
                          boxShadow: isSelected ? '0 0 25px rgba(245, 158, 11, 0.28)' : undefined,
                          position: 'relative',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          minHeight: '135px',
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

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span
                                style={{
                                  width: '10px',
                                  height: '10px',
                                  borderRadius: '50%',
                                  backgroundColor: fam.badgeColor || '#ec4899',
                                  display: 'inline-block',
                                }}
                              />
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                                {fam.origin || 'Heritage'}
                              </span>
                            </div>

                            {currentUser && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFamilyToEdit(fam);
                                  setEditFamilyModalOpen(true);
                                }}
                                className="tile-edit-btn"
                                title={`Edit ${fam.name}`}
                              >
                                <FiEdit2 style={{ fontSize: '0.75rem' }} />
                              </button>
                            )}
                          </div>

                          <h3
                            style={{
                              fontSize: '1rem',
                              marginBottom: '0.25rem',
                              color: isSelected ? '#fef08a' : 'var(--text-primary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={fam.name}
                          >
                            {fam.name}
                          </h3>

                          <p
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--text-secondary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginBottom: '0.5rem',
                              fontStyle: 'italic',
                            }}
                          >
                            &quot;{fam.motto || fam.description || 'Family tree lineage'}&quot;
                          </p>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: '0.72rem',
                            paddingTop: '0.4rem',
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

                <button
                  type="button"
                  onClick={() => scrollStrip(340)}
                  className="family-strip-arrow-btn"
                  title="Scroll right"
                  aria-label="Scroll right"
                >
                  <FiChevronRight />
                </button>
              </div>
            ) : (
              /* Grid View with max-height containment */
              <div className="family-grid-bounded">
                {filteredFamilies.map(fam => {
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
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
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

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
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

                          {currentUser && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFamilyToEdit(fam);
                                setEditFamilyModalOpen(true);
                              }}
                              className="tile-edit-btn"
                              title={`Edit ${fam.name}`}
                            >
                              <FiEdit2 style={{ fontSize: '0.75rem' }} />
                            </button>
                          )}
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
                      </div>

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
            )}
          </>
        )}
      </div>

      {/* Active Family Header Banner & Legend */}
      {activeFamily && (
        <div
          id="family-tree-canvas-section"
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

            {currentUser && (
              <button
                onClick={() => {
                  setFamilyToEdit(activeFamily);
                  setEditFamilyModalOpen(true);
                }}
                className="btn btn-secondary"
                title="Edit family name, motto, origin, or badge color"
              >
                <FiEdit2 /> Edit Family
              </button>
            )}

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
      ) : !loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No family selected.</h3>
        </div>
      ) : null}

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

      {/* Admin Family Edit Modal */}
      {familyToEdit && (
        <FamilyEditModal
          isOpen={editFamilyModalOpen}
          onClose={() => {
            setEditFamilyModalOpen(false);
            setFamilyToEdit(null);
          }}
          family={familyToEdit}
          onSaved={handleFamilySaved}
          onDeleted={handleFamilyDeleted}
        />
      )}

      {/* First-Time Page Load Dear Sweetheart Announcement Modal */}
      <IntroLogoModal
        isOpen={introModalOpen}
        isLoading={loading}
        onClose={handleCloseIntroModal}
      />
    </div>
  );
}
