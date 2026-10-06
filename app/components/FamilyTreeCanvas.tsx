'use client';
import { useState, useMemo } from 'react';
import { Family, FamilyMember } from '@/lib/types';
import {
  FiZoomIn,
  FiZoomOut,
  FiMaximize2,
  FiSearch,
  FiHeart,
  FiBriefcase,
  FiCalendar,
  FiGitBranch,
  FiLayers,
  FiPlus,
  FiArrowLeft,
  FiCornerDownRight,
  FiMinimize2,
  FiVolume2,
  FiMapPin,
  FiExternalLink,
  FiLink,
} from 'react-icons/fi';
import { speakMarathi } from '@/lib/speech';

interface FamilyTreeCanvasProps {
  family: Family;
  allFamilies?: Family[];
  selectedMemberId: string | null;
  onSelectMember: (memberId: string) => void;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
  onAddMemberClick?: () => void;
}

export default function FamilyTreeCanvas({
  family,
  allFamilies = [],
  selectedMemberId,
  onSelectMember,
  onSwitchFamily,
  onAddMemberClick,
}: FamilyTreeCanvasProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'branches' | 'tiers'>('branches');
  // State for maximising a specific branch
  const [focusedBranchId, setFocusedBranchId] = useState<string | null>(null);

  // Helper to resolve spouse in current family or across any other family
  const findSpouseFor = (member: FamilyMember): FamilyMember | undefined => {
    if (!member.spouseId) return undefined;
    const same = family.members.find(m => m.id === member.spouseId);
    if (same) return same;
    if (allFamilies.length > 0) {
      for (const f of allFamilies) {
        const found = f.members.find(m => m.id === member.spouseId);
        if (found) return found;
      }
    }
    return undefined;
  };

  // Find Root Couple (Gen 1 or members without parents)
  const rootMembers = useMemo(() => {
    const gen1 = family.members.filter(m => m.generation === 1);
    if (gen1.length > 0) return gen1;
    return family.members.filter(m => !m.fatherId && !m.motherId);
  }, [family.members]);

  // Root primary & spouse
  const rootCouple = useMemo(() => {
    if (rootMembers.length === 0) return null;
    const primary = rootMembers[0];
    const spouse = primary.spouseId
      ? findSpouseFor(primary)
      : rootMembers.find(m => m.id !== primary.id && m.gender !== primary.gender);
    return { primary, spouse };
  }, [rootMembers, family.members, allFamilies]);

  // Root Children (Generation 2 / direct children of root couple)
  const rootChildrenBranches = useMemo(() => {
    if (!rootCouple) return [];
    const rootIds = new Set<string>();
    rootIds.add(rootCouple.primary.id);
    if (rootCouple.spouse) rootIds.add(rootCouple.spouse.id);

    // Find all children whose fatherId or motherId belongs to rootCouple
    const directChildren = family.members.filter(
      m =>
        (m.fatherId && rootIds.has(m.fatherId)) ||
        (m.motherId && rootIds.has(m.motherId)) ||
        (m.generation === 2 && !rootIds.has(m.id))
    );

    // For each child, find their spouse and their children (Gen 3)
    return directChildren.map(child => {
      const spouse = findSpouseFor(child);

      // Children of this couple (Gen 3)
      const childCoupleIds = new Set<string>([child.id]);
      if (spouse) childCoupleIds.add(spouse.id);

      const grandchildren = family.members.filter(
        m =>
          (m.fatherId && childCoupleIds.has(m.fatherId)) ||
          (m.motherId && childCoupleIds.has(m.motherId))
      );

      // Group grandchildren into those with spouses and their children (Gen 4)
      const subBranches = grandchildren.map(gc => {
        const gcSpouse = findSpouseFor(gc);

        const gcCoupleIds = new Set<string>([gc.id]);
        if (gcSpouse) gcCoupleIds.add(gcSpouse.id);

        const greatGrandchildren = family.members.filter(
          m =>
            (m.fatherId && gcCoupleIds.has(m.fatherId)) ||
            (m.motherId && gcCoupleIds.has(m.motherId))
        );

        return {
          member: gc,
          spouse: gcSpouse,
          children: greatGrandchildren,
        };
      });

      return {
        id: child.id,
        child,
        spouse,
        grandchildren: subBranches,
        totalBranchMembers: 1 + (spouse ? 1 : 0) + subBranches.reduce((acc, sb) => acc + 1 + (sb.spouse ? 1 : 0) + sb.children.length, 0),
      };
    });
  }, [rootCouple, family.members, allFamilies]);

  // The currently focused branch object
  const activeFocusedBranch = useMemo(() => {
    if (!focusedBranchId) return null;
    return rootChildrenBranches.find(b => b.id === focusedBranchId) || null;
  }, [focusedBranchId, rootChildrenBranches]);

  // Group members by generation for "tiers" view mode
  const generationGroups = useMemo(() => {
    const groups: { [key: number]: FamilyMember[] } = {};
    family.members.forEach(m => {
      const gen = m.generation || 1;
      if (!groups[gen]) groups[gen] = [];
      groups[gen].push(m);
    });
    return Object.keys(groups)
      .map(k => Number(k))
      .sort((a, b) => a - b)
      .map(gen => ({
        generation: gen,
        members: groups[gen],
      }));
  }, [family.members]);

  const generationNames: { [key: number]: string } = {
    1: 'Generation I • Founders & Patriarchs',
    2: 'Generation II • Lineage Heirs & Partners',
    3: 'Generation III • Successors & Innovators',
    4: 'Generation IV • The Rising Generation',
  };

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.min(Math.max(0.6, prev + delta), 1.5));
  };

  const resetZoom = () => setZoom(1);

  const isMemberVisible = (m: FamilyMember) => {
    if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
    return true;
  };

  const isMemberHighlighted = (m: FamilyMember) => {
    if (!searchQuery.trim()) return false;
    const q = searchQuery.toLowerCase();
    const fullName = `${m.firstName} ${m.lastName} ${m.maidenName || ''}`.toLowerCase();
    const job = (m.occupation || '').toLowerCase();
    return fullName.includes(q) || job.includes(q);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      {/* Top Toolbar: Search, Filters, View Mode, Zoom */}
      <div
        className="glassmorphism"
        style={{
          padding: '0.85rem 1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          borderRadius: 'var(--radius-md)',
        }}
      >
        {/* Search */}
        <div style={{ position: 'relative', minWidth: '220px', flex: '1 1 240px', maxWidth: '340px' }}>
          <FiSearch
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
              fontSize: '0.95rem',
            }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Search member, maiden name, job..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.4rem' }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* View Mode Toggle: Couple Branches vs Generational Tiers */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(0,0,0,0.3)', padding: '0.25rem', borderRadius: '10px' }}>
          <button
            onClick={() => {
              setViewMode('branches');
            }}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.85rem',
              fontSize: '0.82rem',
              borderRadius: '8px',
              gap: '0.4rem',
              background: viewMode === 'branches' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(236, 72, 153, 0.2))' : 'transparent',
              borderColor: viewMode === 'branches' ? 'var(--accent-gold)' : 'transparent',
              color: viewMode === 'branches' ? '#fef08a' : 'var(--text-secondary)',
            }}
            title="Show each couple and their children in distinct family branches"
          >
            <FiGitBranch /> Couple Branches View
          </button>
          <button
            onClick={() => {
              setViewMode('tiers');
              setFocusedBranchId(null);
            }}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.85rem',
              fontSize: '0.82rem',
              borderRadius: '8px',
              gap: '0.4rem',
              background: viewMode === 'tiers' ? 'rgba(255,255,255,0.15)' : 'transparent',
              borderColor: 'transparent',
              color: viewMode === 'tiers' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
            title="Show horizontal generation tiers"
          >
            <FiLayers /> Generation Tiers
          </button>
        </div>

        {/* Gender Filter Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(0,0,0,0.3)', padding: '0.25rem', borderRadius: '10px' }}>
          <button
            onClick={() => setGenderFilter('all')}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.75rem',
              fontSize: '0.8rem',
              borderRadius: '8px',
              background: genderFilter === 'all' ? 'rgba(255,255,255,0.15)' : 'transparent',
              borderColor: 'transparent',
            }}
          >
            All ({family.members.length})
          </button>
          <button
            onClick={() => setGenderFilter('male')}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.75rem',
              fontSize: '0.8rem',
              borderRadius: '8px',
              color: 'var(--male-primary)',
              background: genderFilter === 'male' ? 'var(--male-gradient-start)' : 'transparent',
              borderColor: genderFilter === 'male' ? 'var(--male-primary)' : 'transparent',
            }}
          >
            ♂ Men
          </button>
          <button
            onClick={() => setGenderFilter('female')}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.75rem',
              fontSize: '0.8rem',
              borderRadius: '8px',
              color: 'var(--female-primary)',
              background: genderFilter === 'female' ? 'var(--female-gradient-start)' : 'transparent',
              borderColor: genderFilter === 'female' ? 'var(--female-primary)' : 'transparent',
            }}
          >
            ♀ Women
          </button>
        </div>

        {/* Zoom & Add Member */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {onAddMemberClick && (
            <button
              onClick={onAddMemberClick}
              className="btn btn-rose"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem', gap: '0.35rem' }}
            >
              <FiPlus /> Add Member
            </button>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(0,0,0,0.3)', padding: '0.25rem', borderRadius: '10px' }}>
            <button
              onClick={() => handleZoom(-0.1)}
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', borderRadius: '6px' }}
              title="Zoom Out"
            >
              <FiZoomOut />
            </button>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', padding: '0 0.35rem', minWidth: '40px', textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => handleZoom(0.1)}
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', borderRadius: '6px' }}
              title="Zoom In"
            >
              <FiZoomIn />
            </button>
            <button
              onClick={resetZoom}
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', borderRadius: '6px' }}
              title="Reset Zoom"
            >
              <FiMaximize2 />
            </button>
          </div>
        </div>
      </div>

      {/* Sibling Branch Navigator & Focus Bar */}
      {viewMode === 'branches' && rootChildrenBranches.length > 0 && (
        <div
          className="glassmorphism"
          style={{
            padding: '0.65rem 1rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            fontSize: '0.82rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              🌿 Branches ({rootChildrenBranches.length}):
            </span>
            <button
              onClick={() => setFocusedBranchId(null)}
              className={`sibling-switcher-pill ${!focusedBranchId ? 'active' : ''}`}
            >
              All Branches Overview
            </button>
            {rootChildrenBranches.map(({ child, spouse, totalBranchMembers }) => {
              const isFocused = focusedBranchId === child.id;
              const name = spouse
                ? `${child.firstName} & ${spouse.firstName}`
                : `${child.firstName} ${child.lastName}`;

              return (
                <button
                  key={child.id}
                  onClick={() => setFocusedBranchId(child.id)}
                  className={`sibling-switcher-pill ${isFocused ? 'active' : ''}`}
                >
                  ⤢ Branch of {name} ({totalBranchMembers})
                </button>
              );
            })}
          </div>

          {focusedBranchId && (
            <button
              onClick={() => setFocusedBranchId(null)}
              className="btn btn-secondary"
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.78rem', gap: '0.35rem' }}
            >
              <FiMinimize2 /> Show All Branches
            </button>
          )}
        </div>
      )}

      {/* Legend Bar: Male, Female, Adopted, Couple */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1.25rem',
          padding: '0.35rem 1rem',
          fontSize: '0.82rem',
          color: 'var(--text-secondary)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--male-primary)' }} />
          <strong>Men</strong> (Sapphire Azure)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'var(--female-primary)' }} />
          <strong>Women</strong> (Ruby Rose)
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <span className="adopted-badge" style={{ padding: '0.1rem 0.45rem' }}>🌿 Adopted</span>
          <strong>Adopted Member</strong>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ color: '#fb7185' }}>⚭</span>
          <strong>Married Couple</strong>
        </span>
      </div>

      {/* Interactive Family Tree Canvas */}
      <div
        style={{
          background: 'radial-gradient(ellipse at center, rgba(16, 28, 48, 0.7) 0%, rgba(6, 11, 19, 0.98) 100%)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          boxShadow: 'inset 0 2px 20px rgba(0, 0, 0, 0.6), 0 10px 40px rgba(0,0,0,0.5)',
          overflowX: 'auto',
          padding: '2.5rem 1.5rem',
          minHeight: '650px',
          position: 'relative',
        }}
      >
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 0.2s ease-out',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2.5rem',
            minWidth: 'fit-content',
            paddingBottom: '2.5rem',
          }}
        >
          {/* ========================================================================= */}
          {/* MODE 1: COUPLE & FAMILY BRANCHES VIEW                                    */}
          {/* ========================================================================= */}
          {viewMode === 'branches' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
              {/* IF A SPECIFIC BRANCH IS MAXIMISED / FOCUSED */}
              {activeFocusedBranch ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '1200px' }}>
                  {/* Focus Header Banner */}
                  <div className="branch-focused-banner" style={{ marginBottom: '2rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontSize: '1.25rem' }}>🌿</span>
                        <h2 style={{ fontSize: '1.4rem', color: '#fef08a' }}>
                          Maximised View: Branch of {activeFocusedBranch.child.firstName} & {activeFocusedBranch.spouse?.firstName || 'Family'}
                        </h2>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <FiCornerDownRight style={{ color: 'var(--accent-gold)' }} />
                        Lineage: Child of {rootCouple?.primary.firstName} & {rootCouple?.spouse?.firstName || 'Ancestors'} • {activeFocusedBranch.totalBranchMembers} Members in this Branch
                      </div>
                    </div>

                    <button
                      onClick={() => setFocusedBranchId(null)}
                      className="btn btn-rose"
                      style={{ padding: '0.5rem 1.15rem', fontSize: '0.88rem', gap: '0.4rem' }}
                    >
                      <FiArrowLeft /> Back to Full Tree
                    </button>
                  </div>

                  {/* Render the Single Maximised Branch with Full Width */}
                  <div
                    className="branch-container"
                    style={{
                      width: '100%',
                      padding: '2.5rem 2rem',
                      background: 'rgba(15, 23, 42, 0.88)',
                      borderColor: 'var(--accent-gold)',
                      boxShadow: '0 0 35px rgba(245, 158, 11, 0.2), 0 20px 50px rgba(0,0,0,0.6)',
                    }}
                  >
                    <BranchContent
                      child={activeFocusedBranch.child}
                      spouse={activeFocusedBranch.spouse}
                      grandchildren={activeFocusedBranch.grandchildren}
                      allFamilies={allFamilies}
                      currentFamilyId={family.id}
                      onSwitchFamily={onSwitchFamily}
                      selectedMemberId={selectedMemberId}
                      onSelectMember={onSelectMember}
                      isMemberVisible={isMemberVisible}
                      isMemberHighlighted={isMemberHighlighted}
                      isMaximised={true}
                    />
                  </div>
                </div>
              ) : (
                /* FULL OVERVIEW WITH ROOT COUPLE AND ALL BRANCHES */
                <>
                  {/* ROOT PATRIARCH & MATRIARCH COUPLE (B and C) */}
                  {rootCouple && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                      <div className="generation-header-pill" style={{ marginBottom: '1.25rem' }}>
                        <span>👑</span>
                        <span>Root Patriarch & Matriarch (Generation I)</span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.85rem',
                          background: 'rgba(245, 158, 11, 0.08)',
                          padding: '1rem 1.5rem',
                          borderRadius: '24px',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                          boxShadow: '0 10px 30px rgba(245, 158, 11, 0.15)',
                        }}
                      >
                        {isMemberVisible(rootCouple.primary) && (
                          <MemberCard
                            member={rootCouple.primary}
                            allFamilies={allFamilies}
                            currentFamilyId={family.id}
                            onSwitchFamily={onSwitchFamily}
                            isSelected={selectedMemberId === rootCouple.primary.id}
                            isHighlighted={isMemberHighlighted(rootCouple.primary)}
                            onClick={() => onSelectMember(rootCouple.primary.id)}
                          />
                        )}

                        {rootCouple.spouse && isMemberVisible(rootCouple.spouse) && (
                          <>
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <div
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  background: 'rgba(244, 63, 94, 0.2)',
                                  border: '1px solid rgba(244, 63, 94, 0.5)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#fb7185',
                                  fontSize: '0.9rem',
                                  boxShadow: '0 0 12px rgba(244, 63, 94, 0.3)',
                                }}
                                title="Married Couple"
                              >
                                <FiHeart />
                              </div>
                              <span style={{ fontSize: '0.65rem', color: '#fb7185', marginTop: '2px', fontWeight: 600 }}>
                                ⚭
                              </span>
                              {(rootCouple.primary.marriageDate || rootCouple.spouse.marriageDate) && (
                                <span
                                  style={{
                                    fontSize: '0.6rem',
                                    color: '#fbcfe8',
                                    background: 'rgba(244, 63, 94, 0.25)',
                                    border: '1px solid rgba(244, 63, 94, 0.4)',
                                    padding: '1px 6px',
                                    borderRadius: '6px',
                                    whiteSpace: 'nowrap',
                                    marginTop: '2px',
                                  }}
                                  title={`Married: ${rootCouple.primary.marriageDate || rootCouple.spouse.marriageDate}${rootCouple.primary.marriagePlace ? ` at ${rootCouple.primary.marriagePlace}` : ''}`}
                                >
                                  {new Date(rootCouple.primary.marriageDate || rootCouple.spouse.marriageDate!).getFullYear()}
                                </span>
                              )}
                            </div>

                            <MemberCard
                              member={rootCouple.spouse}
                              allFamilies={allFamilies}
                              currentFamilyId={family.id}
                              onSwitchFamily={onSwitchFamily}
                              isSelected={selectedMemberId === rootCouple.spouse.id}
                              isHighlighted={isMemberHighlighted(rootCouple.spouse)}
                              onClick={() => onSelectMember(rootCouple.spouse!.id)}
                            />
                          </>
                        )}
                      </div>

                      {/* Vertical Trunk Connector leading to Children Branches */}
                      {rootChildrenBranches.length > 0 && (
                        <div
                          style={{
                            height: '3rem',
                            width: '3px',
                            background: 'linear-gradient(to bottom, rgba(245, 158, 11, 0.6), rgba(56, 189, 248, 0.6))',
                            marginTop: '1rem',
                            marginBottom: '0.5rem',
                          }}
                        />
                      )}
                    </div>
                  )}

                  {/* BRANCHES OF DIRECT CHILDREN (e.g. Son A & Wife D, Daughter E & Partner) */}
                  {rootChildrenBranches.length > 0 && (
                    <div style={{ width: '100%', position: 'relative' }}>
                      {/* Horizontal distributor bar across branches */}
                      <div
                        style={{
                          height: '2px',
                          background: 'linear-gradient(90deg, transparent 5%, rgba(56, 189, 248, 0.4) 20%, rgba(244, 63, 94, 0.4) 80%, transparent 95%)',
                          marginBottom: '2rem',
                        }}
                      />

                      {/* All Branches Row */}
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'nowrap',
                          justifyContent: 'center',
                          gap: '2.5rem',
                          alignItems: 'flex-start',
                        }}
                      >
                        {rootChildrenBranches.map(({ id, child, spouse, grandchildren, totalBranchMembers }) => {
                          const childVisible = isMemberVisible(child);
                          const spouseVisible = spouse ? isMemberVisible(spouse) : false;

                          if (!childVisible && !spouseVisible && grandchildren.length === 0) return null;

                          return (
                            <div
                              key={child.id}
                              className="branch-container"
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                minWidth: grandchildren.length > 1 ? `${grandchildren.length * 240 + 60}px` : '320px',
                                maxWidth: '780px',
                              }}
                            >
                              {/* Branch Header with Title Pill and Maximise Button */}
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  width: '100%',
                                  gap: '0.75rem',
                                  marginBottom: '1.25rem',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <div
                                  className="branch-title-pill"
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => setFocusedBranchId(id)}
                                  title="Click to maximise this branch"
                                >
                                  <FiGitBranch style={{ color: 'var(--accent-gold)' }} />
                                  <span>Branch of {child.firstName} & {spouse?.firstName || 'Family'}</span>
                                  <span style={{ opacity: 0.6 }}>• {totalBranchMembers}</span>
                                </div>

                                <button
                                  onClick={() => setFocusedBranchId(id)}
                                  className="branch-maximise-btn"
                                  title="Maximise this branch into dedicated full view"
                                >
                                  <FiMaximize2 /> Maximise Branch
                                </button>
                              </div>

                              {/* Branch Inner Content */}
                              <BranchContent
                                child={child}
                                spouse={spouse}
                                grandchildren={grandchildren}
                                allFamilies={allFamilies}
                                currentFamilyId={family.id}
                                onSwitchFamily={onSwitchFamily}
                                selectedMemberId={selectedMemberId}
                                onSelectMember={onSelectMember}
                                isMemberVisible={isMemberVisible}
                                isMemberHighlighted={isMemberHighlighted}
                                isMaximised={false}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            // =========================================================================
            // MODE 2: CLASSIC GENERATIONAL TIERS VIEW
            // =========================================================================
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3.5rem', width: '100%' }}>
              {generationGroups.map((genGroup, genIndex) => {
                const title = generationNames[genGroup.generation] || `Generation ${genGroup.generation}`;

                return (
                  <div key={genGroup.generation} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
                    <div className="generation-header-pill" style={{ marginBottom: '1.5rem' }}>
                      <span>👑</span>
                      <span>{title}</span>
                      <span style={{ opacity: 0.6 }}>• {genGroup.members.length} members</span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.75rem' }}>
                      {genGroup.members.map(member => (
                        isMemberVisible(member) && (
                          <MemberCard
                            key={member.id}
                            member={member}
                            allFamilies={allFamilies}
                            currentFamilyId={family.id}
                            onSwitchFamily={onSwitchFamily}
                            isSelected={selectedMemberId === member.id}
                            isHighlighted={isMemberHighlighted(member)}
                            onClick={() => onSelectMember(member.id)}
                          />
                        )
                      ))}
                    </div>

                    {genIndex < generationGroups.length - 1 && (
                      <div
                        style={{
                          height: '3.5rem',
                          width: '2px',
                          background: 'linear-gradient(to bottom, rgba(56, 189, 248, 0.4), rgba(244, 63, 94, 0.4))',
                          marginTop: '1.25rem',
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// Subcomponent: BranchContent (renders couple and their descendants)
// ----------------------------------------------------------------------
function BranchContent({
  child,
  spouse,
  grandchildren,
  allFamilies = [],
  currentFamilyId,
  onSwitchFamily,
  selectedMemberId,
  onSelectMember,
  isMemberVisible,
  isMemberHighlighted,
  isMaximised,
}: {
  child: FamilyMember;
  spouse?: FamilyMember;
  grandchildren: {
    member: FamilyMember;
    spouse?: FamilyMember;
    children: FamilyMember[];
  }[];
  allFamilies?: Family[];
  currentFamilyId?: string;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
  selectedMemberId: string | null;
  onSelectMember: (id: string) => void;
  isMemberVisible: (m: FamilyMember) => boolean;
  isMemberHighlighted: (m: FamilyMember) => boolean;
  isMaximised: boolean;
}) {
  const childVisible = isMemberVisible(child);
  const spouseVisible = spouse ? isMemberVisible(spouse) : false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      {/* Branch Parents / Couple (e.g. Son A + Wife D) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          background: 'rgba(0, 0, 0, 0.4)',
          padding: isMaximised ? '1.15rem 1.5rem' : '0.85rem 1.15rem',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: isMaximised ? '0 12px 30px rgba(0,0,0,0.5)' : '0 8px 24px rgba(0,0,0,0.3)',
        }}
      >
        {childVisible && (
          <MemberCard
            member={child}
            allFamilies={allFamilies}
            currentFamilyId={currentFamilyId}
            onSwitchFamily={onSwitchFamily}
            isSelected={selectedMemberId === child.id}
            isHighlighted={isMemberHighlighted(child)}
            onClick={() => onSelectMember(child.id)}
          />
        )}

        {spouse && spouseVisible && (
          <>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  background: 'rgba(244, 63, 94, 0.2)',
                  border: '1px solid rgba(244, 63, 94, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fb7185',
                  fontSize: '0.85rem',
                }}
              >
                <FiHeart />
              </div>
              <span style={{ fontSize: '0.62rem', color: '#fb7185', marginTop: '2px', fontWeight: 600 }}>
                ⚭
              </span>
              {(child.marriageDate || spouse.marriageDate) && (
                <span
                  style={{
                    fontSize: '0.58rem',
                    color: '#fbcfe8',
                    background: 'rgba(244, 63, 94, 0.25)',
                    border: '1px solid rgba(244, 63, 94, 0.35)',
                    padding: '1px 5px',
                    borderRadius: '6px',
                    whiteSpace: 'nowrap',
                    marginTop: '2px',
                  }}
                  title={`Married: ${child.marriageDate || spouse.marriageDate}${child.marriagePlace ? ` at ${child.marriagePlace}` : ''}`}
                >
                  {new Date(child.marriageDate || spouse.marriageDate!).getFullYear()}
                </span>
              )}
            </div>

            <MemberCard
              member={spouse}
              allFamilies={allFamilies}
              currentFamilyId={currentFamilyId}
              onSwitchFamily={onSwitchFamily}
              isSelected={selectedMemberId === spouse.id}
              isHighlighted={isMemberHighlighted(spouse)}
              onClick={() => onSelectMember(spouse.id)}
            />
          </>
        )}
      </div>

      {/* Children of this Couple Branch (e.g. 3 Children) */}
      {grandchildren.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            marginTop: isMaximised ? '2rem' : '1.25rem',
          }}
        >
          {/* Vertical connector down to children */}
          <div
            style={{
              height: isMaximised ? '3rem' : '2rem',
              width: '2px',
              background: 'linear-gradient(to bottom, rgba(56, 189, 248, 0.6), rgba(244, 63, 94, 0.6))',
            }}
          />

          <div
            style={{
              fontSize: '0.74rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--text-secondary)',
              marginBottom: '1rem',
              background: 'rgba(0,0,0,0.35)',
              padding: '0.3rem 0.85rem',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            Children of {child.firstName} & {spouse?.firstName || 'Partner'} ({grandchildren.length})
          </div>

          {/* Row of Children */}
          <div
            style={{
              display: 'flex',
              flexWrap: isMaximised ? 'wrap' : 'wrap',
              justifyContent: 'center',
              gap: isMaximised ? '2.5rem' : '1.5rem',
              width: '100%',
            }}
          >
            {grandchildren.map(({ member: gcMember, spouse: gcSpouse, children: greatGrandchildren }) => {
              const gcVisible = isMemberVisible(gcMember);
              const gcSpouseVisible = gcSpouse ? isMemberVisible(gcSpouse) : false;

              if (!gcVisible && !gcSpouseVisible) return null;

              return (
                <div
                  key={gcMember.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.85rem',
                    background: isMaximised ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                    padding: isMaximised ? '1.25rem' : '0',
                    borderRadius: '20px',
                    border: isMaximised ? '1px solid rgba(255, 255, 255, 0.07)' : 'none',
                  }}
                >
                  {/* Child (or couple if married) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                      background: gcSpouse ? 'rgba(0,0,0,0.3)' : 'transparent',
                      padding: gcSpouse ? '0.6rem 0.85rem' : '0',
                      borderRadius: '16px',
                      border: gcSpouse ? '1px dashed rgba(255,255,255,0.12)' : 'none',
                    }}
                  >
                    {gcVisible && (
                      <MemberCard
                        member={gcMember}
                        allFamilies={allFamilies}
                        currentFamilyId={currentFamilyId}
                        onSwitchFamily={onSwitchFamily}
                        isSelected={selectedMemberId === gcMember.id}
                        isHighlighted={isMemberHighlighted(gcMember)}
                        onClick={() => onSelectMember(gcMember.id)}
                      />
                    )}

                    {gcSpouse && gcSpouseVisible && (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                          }}
                        >
                          <FiHeart style={{ color: '#fb7185', fontSize: '0.78rem' }} />
                          <span style={{ fontSize: '0.6rem', color: '#fb7185' }}>⚭</span>
                          {(gcMember.marriageDate || gcSpouse.marriageDate) && (
                            <span
                              style={{
                                fontSize: '0.56rem',
                                color: '#fbcfe8',
                                background: 'rgba(244, 63, 94, 0.25)',
                                padding: '1px 4px',
                                borderRadius: '4px',
                                whiteSpace: 'nowrap',
                                marginTop: '1px',
                              }}
                            >
                              {new Date(gcMember.marriageDate || gcSpouse.marriageDate!).getFullYear()}
                            </span>
                          )}
                        </div>

                        <MemberCard
                          member={gcSpouse}
                          allFamilies={allFamilies}
                          currentFamilyId={currentFamilyId}
                          onSwitchFamily={onSwitchFamily}
                          isSelected={selectedMemberId === gcSpouse.id}
                          isHighlighted={isMemberHighlighted(gcSpouse)}
                          onClick={() => onSelectMember(gcSpouse.id)}
                        />
                      </>
                    )}
                  </div>

                  {/* Great-grandchildren (Generation 4 under this child) */}
                  {greatGrandchildren.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        marginTop: '0.5rem',
                        width: '100%',
                      }}
                    >
                      <div
                        style={{
                          height: '1.5rem',
                          width: '2px',
                          background: 'rgba(255,255,255,0.25)',
                          marginBottom: '0.5rem',
                        }}
                      />
                      <div
                        style={{
                          fontSize: '0.68rem',
                          color: 'var(--text-muted)',
                          textTransform: 'uppercase',
                          marginBottom: '0.5rem',
                        }}
                      >
                        Grandchildren ({greatGrandchildren.length})
                      </div>
                      <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {greatGrandchildren.map(ggc => (
                          isMemberVisible(ggc) && (
                            <MemberCard
                              key={ggc.id}
                              member={ggc}
                              allFamilies={allFamilies}
                              currentFamilyId={currentFamilyId}
                              onSwitchFamily={onSwitchFamily}
                              isSelected={selectedMemberId === ggc.id}
                              isHighlighted={isMemberHighlighted(ggc)}
                              onClick={() => onSelectMember(ggc.id)}
                            />
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Subcomponent: Individual Member Card without Avatar (Pure Typography & Marathi Voice)
// ----------------------------------------------------------------------
function MemberCard({
  member,
  allFamilies = [],
  currentFamilyId,
  onSwitchFamily,
  isSelected,
  isHighlighted,
  onClick,
}: {
  member: FamilyMember;
  allFamilies?: Family[];
  currentFamilyId?: string;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
  isSelected: boolean;
  isHighlighted: boolean;
  onClick: () => void;
}) {
  const isMale = member.gender === 'male';
  const isFemale = member.gender === 'female';

  // Check if married to a spouse present in any of the other given families
  const crossFamilySpouseInfo = useMemo(() => {
    if (!member.spouseId || !allFamilies || allFamilies.length === 0) return null;
    for (const f of allFamilies) {
      if (f.id !== currentFamilyId) {
        const found = f.members.find(m => m.id === member.spouseId);
        if (found) {
          return { spouse: found, spouseFamily: f };
        }
      }
    }
    return null;
  }, [member.spouseId, allFamilies, currentFamilyId]);

  const cardClass = isMale
    ? 'member-card-male'
    : isFemale
    ? 'member-card-female'
    : 'member-card-other';

  return (
    <div
      onClick={onClick}
      className={`${cardClass} ${isHighlighted ? 'highlighted-member' : ''}`}
      style={{
        padding: '0.95rem 1rem',
        borderRadius: '16px',
        width: '220px',
        cursor: 'pointer',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
        outline: isSelected ? '2px solid var(--accent-gold)' : 'none',
        boxShadow: isSelected
          ? '0 0 25px rgba(245, 158, 11, 0.6), 0 10px 30px rgba(0,0,0,0.5)'
          : undefined,
        transform: isSelected ? 'translateY(-4px) scale(1.03)' : undefined,
      }}
    >
      {/* Top badges: Gender, Adopted, Living */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.55rem', gap: '0.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span
            className={isMale ? 'gender-badge-male' : isFemale ? 'gender-badge-female' : ''}
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '0.2rem 0.5rem',
              borderRadius: '10px',
              textTransform: 'uppercase',
            }}
          >
            {isMale ? '♂ Male' : isFemale ? '♀ Female' : 'Other'}
          </span>

          {/* ADOPTED ENTRY BADGE */}
          {member.isAdopted && (
            <span className="adopted-badge" title="Adopted into the family">
              🌿 Adopted
            </span>
          )}
        </div>

        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: '0.68rem',
            color: member.isLiving ? '#34d399' : 'var(--text-muted)',
            fontWeight: 500,
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: member.isLiving ? '#10b981' : '#64748b',
            }}
          />
          {member.isLiving ? 'Living' : 'Deceased'}
        </span>
      </div>

      {/* English Full Name */}
      <div style={{ marginBottom: '0.4rem' }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: '1rem',
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            lineHeight: 1.25,
          }}
        >
          {member.firstName} {member.lastName}
        </div>

        {/* ELSE: If NOT cross-family linked, show the surname of that family and if father name available, add it */}
        {!crossFamilySpouseInfo && (member.maidenSurname || member.maidenName) && (
          <div
            style={{
              fontSize: '0.72rem',
              color: '#f472b6',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.2rem',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '0.15rem',
            }}
            title={`माहेरचे नाव: ${member.maidenFatherName ? member.maidenFatherName + ' ' : ''}${member.maidenSurname || member.maidenName}`}
          >
            <span>माहेर:</span>
            <span>{member.maidenFatherName ? `${member.maidenFatherName} ` : ''}{member.maidenSurname || member.maidenName}</span>
          </div>
        )}
      </div>

      {/* Cross-Family Spouse Link Button: When married & spouse is in other given family */}
      {crossFamilySpouseInfo && (
        <div style={{ marginBottom: '0.5rem' }}>
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              if (onSwitchFamily) {
                onSwitchFamily(crossFamilySpouseInfo.spouseFamily.id, crossFamilySpouseInfo.spouse.id);
              }
            }}
            className="btn btn-rose"
            style={{
              width: '100%',
              padding: '0.36rem 0.5rem',
              fontSize: '0.72rem',
              borderRadius: '8px',
              gap: '0.3rem',
              justifyContent: 'center',
              fontWeight: 700,
              background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.95) 0%, rgba(225, 29, 72, 0.95) 100%)',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(244, 63, 94, 0.35)',
              display: 'flex',
              alignItems: 'center',
            }}
            title={`Go to ${crossFamilySpouseInfo.spouseFamily.name} tree`}
          >
            <FiExternalLink style={{ fontSize: '0.8rem', flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              🌿 Go to {crossFamilySpouseInfo.spouseFamily.name.replace(/^The\s+/, '').split(' ')[0]} Tree →
            </span>
          </button>
        </div>
      )}

      {/* Marathi Name Banner with Voice Pronunciation Icon */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '0.55rem',
          padding: '0.35rem 0.6rem',
          borderRadius: '10px',
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.92rem',
              fontWeight: 600,
              color: '#fef08a',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={member.marathiName || `${member.firstName} ${member.lastName}`}
          >
            {member.marathiName || `${member.firstName} ${member.lastName}`}
          </div>
        </div>

        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            speakMarathi(member.marathiName || `${member.firstName} ${member.lastName}`);
          }}
          title="मराठीत नाव ऐका (Hear Marathi Voice Pronunciation)"
          style={{
            background: 'rgba(245, 158, 11, 0.22)',
            border: '1px solid rgba(245, 158, 11, 0.5)',
            color: '#fef08a',
            borderRadius: '50%',
            width: '26px',
            height: '26px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '0.85rem',
            marginLeft: '0.45rem',
            flexShrink: 0,
            transition: 'transform 0.15s ease, background 0.15s ease',
          }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.15)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
        >
          <FiVolume2 />
        </button>
      </div>

      {/* Marriage Date & Place if present */}
      {(member.marriageDate || member.marriagePlace) && (
        <div
          style={{
            fontSize: '0.72rem',
            color: '#fb7185',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            marginBottom: '0.25rem',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={`Married: ${member.marriageDate || ''} ${member.marriagePlace || ''}`}
        >
          <span style={{ fontWeight: 700 }}>⚭</span>
          <span>
            {member.marriageDate ? new Date(member.marriageDate).getFullYear() : 'Married'}
            {member.marriagePlace ? ` • ${member.marriagePlace.split(',')[0]}` : ''}
          </span>
        </div>
      )}

      {/* Birth Place */}
      {member.birthPlace && (
        <div
          style={{
            fontSize: '0.72rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            marginBottom: '0.25rem',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          <FiMapPin style={{ flexShrink: 0, color: 'var(--accent-gold)', opacity: 0.85 }} />
          <span>{member.birthPlace}</span>
        </div>
      )}

      {/* Profession */}
      {member.occupation && (
        <div
          style={{
            fontSize: '0.72rem',
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            marginBottom: '0.25rem',
          }}
        >
          <FiBriefcase style={{ flexShrink: 0, opacity: 0.7 }} />
          <span>{member.occupation}</span>
        </div>
      )}

      {/* Birth / Death Year */}
      <div
        style={{
          fontSize: '0.7rem',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
        }}
      >
        <FiCalendar style={{ flexShrink: 0, opacity: 0.7 }} />
        <span>
          {member.birthDate ? new Date(member.birthDate).getFullYear() : 'Unknown'}
          {member.deathDate ? ` - ${new Date(member.deathDate).getFullYear()}` : ''}
        </span>
      </div>
    </div>
  );
}

