'use client';
import React, { useState, useMemo } from 'react';
import { Family, FamilyMember, getSpouseIds } from '@/lib/types';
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

export interface GrandchildSubBranch {
  member: FamilyMember;
  spouses: FamilyMember[];
  children: FamilyMember[];
}

export interface BranchUnionGroup {
  spouse?: FamilyMember;
  label: string;
  grandchildren: GrandchildSubBranch[];
}

export interface RootBranch {
  id: string;
  child: FamilyMember;
  spouses: FamilyMember[];
  unionGroups: BranchUnionGroup[];
  totalBranchMembers: number;
}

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

  // Helper to resolve all spouses in current family or across any other family
  const findSpousesFor = (member: FamilyMember): FamilyMember[] => {
    const ids = getSpouseIds(member);
    if (ids.length === 0) return [];
    const foundMembers: FamilyMember[] = [];
    const idSet = new Set(ids);
    for (const id of idSet) {
      const same = family.members.find(m => m.id === id);
      if (same) {
        foundMembers.push(same);
        continue;
      }
      if (allFamilies.length > 0) {
        for (const f of allFamilies) {
          const found = f.members.find(m => m.id === id);
          if (found) {
            foundMembers.push(found);
            break;
          }
        }
      }
    }
    return foundMembers;
  };

  const findSpouseFor = (member: FamilyMember): FamilyMember | undefined => {
    return findSpousesFor(member)[0];
  };

  // Find Root Couple (Gen 1 or members without parents)
  const rootMembers = useMemo(() => {
    const gen1 = family.members.filter(m => m.generation === 1);
    if (gen1.length > 0) return gen1;
    return family.members.filter(m => !m.fatherId && !m.motherId);
  }, [family.members]);

  // Root primary & all spouses
  const rootCouple = useMemo(() => {
    if (rootMembers.length === 0) return null;
    const primary = rootMembers[0];
    const spouses = findSpousesFor(primary);
    if (spouses.length === 0) {
      const alt = rootMembers.find(m => m.id !== primary.id && m.gender !== primary.gender);
      if (alt) spouses.push(alt);
    }
    return { primary, spouses };
  }, [rootMembers, family.members, allFamilies]);

  // Root Children (Generation 2 / direct children of root couple)
  const rootChildrenBranches = useMemo((): RootBranch[] => {
    if (!rootCouple) return [];
    const rootIds = new Set<string>();
    rootIds.add(rootCouple.primary.id);
    rootCouple.spouses.forEach(s => rootIds.add(s.id));

    const isDirectBloodChildOfRoot = (m: FamilyMember) => {
      return Boolean(
        (m.fatherId && rootIds.has(m.fatherId)) ||
        (m.motherId && rootIds.has(m.motherId))
      );
    };

    // 1. Direct blood children of root couple
    const bloodChildren = family.members.filter(
      m => isDirectBloodChildOfRoot(m) && !rootIds.has(m.id)
    );

    // 2. Identify spouses of blood children so they don't get picked as duplicate separate branch heads
    const bloodChildIds = new Set(bloodChildren.map(bc => bc.id));
    const bloodSpouseIds = new Set<string>();
    bloodChildren.forEach(bc => {
      getSpouseIds(bc).forEach(sId => bloodSpouseIds.add(sId));
    });

    // 3. Other Gen 2 candidates: only members who are NOT blood children and NOT spouses of blood children,
    // AND they must have a link (fatherId, motherId, or spouse) - members without any link are NOT blood relatives!
    const otherGen2Candidates = family.members.filter(
      m =>
        m.generation === 2 &&
        !rootIds.has(m.id) &&
        !bloodChildIds.has(m.id) &&
        !bloodSpouseIds.has(m.id) &&
        (m.fatherId || m.motherId || getSpouseIds(m).length > 0)
    );

    const candidateMembers = [...bloodChildren, ...otherGen2Candidates];

    const processedMemberIds = new Set<string>();
    const branches: RootBranch[] = [];

    for (const member of candidateMembers) {
      if (processedMemberIds.has(member.id)) {
        continue;
      }

      let primary = member;
      let branchSpouses = findSpousesFor(member);

      // Determine primary lineage child:
      // If any spouse is a direct blood child and primary is not, swap so the blood child is primary!
      const bloodSpouse = branchSpouses.find(s => isDirectBloodChildOfRoot(s));
      if (bloodSpouse && !isDirectBloodChildOfRoot(primary)) {
        primary = bloodSpouse;
        branchSpouses = findSpousesFor(bloodSpouse);
        if (!branchSpouses.some(s => s.id === member.id)) {
          branchSpouses.push(member);
        }
      }

      // Mark both primary and all spouses as processed so this couple is NEVER processed twice into duplicate branches!
      processedMemberIds.add(primary.id);
      branchSpouses.forEach(s => processedMemberIds.add(s.id));

      // Couple IDs for this branch
      const coupleIds = new Set<string>([primary.id, ...branchSpouses.map(s => s.id)]);

      // Gen 3: Children of this couple branch
      const isChildOfThisCouple = (m: FamilyMember) => {
        return Boolean(
          (m.fatherId && coupleIds.has(m.fatherId)) ||
          (m.motherId && coupleIds.has(m.motherId))
        );
      };

      const grandchildrenCandidates = family.members.filter(m => isChildOfThisCouple(m));

      // Deduplicate grandchildren couples (Gen 3)
      const processedGcIds = new Set<string>();
      const subBranches: GrandchildSubBranch[] = [];

      for (const gc of grandchildrenCandidates) {
        if (processedGcIds.has(gc.id)) {
          continue;
        }

        let gcPrimary = gc;
        let gcSpouses = findSpousesFor(gc);

        // If any spouse is a blood child of this couple and primary is not, prefer spouse as primary
        const bloodGcPartner = gcSpouses.find(s => isChildOfThisCouple(s));
        if (bloodGcPartner && !isChildOfThisCouple(gcPrimary)) {
          gcPrimary = bloodGcPartner;
          gcSpouses = findSpousesFor(bloodGcPartner);
          if (!gcSpouses.some(s => s.id === gc.id)) {
            gcSpouses.push(gc);
          }
        }

        processedGcIds.add(gcPrimary.id);
        gcSpouses.forEach(s => processedGcIds.add(s.id));

        const gcCoupleIds = new Set<string>([gcPrimary.id, ...gcSpouses.map(s => s.id)]);

        const isChildOfGcCouple = (m: FamilyMember) => {
          return Boolean(
            (m.fatherId && gcCoupleIds.has(m.fatherId)) ||
            (m.motherId && gcCoupleIds.has(m.motherId))
          );
        };

        const greatGrandchildrenCandidates = family.members.filter(m => isChildOfGcCouple(m));

        // Deduplicate great-grandchildren couples (if any)
        const processedGgcIds = new Set<string>();
        const deduplicatedGgc: FamilyMember[] = [];

        for (const ggc of greatGrandchildrenCandidates) {
          if (processedGgcIds.has(ggc.id)) continue;
          processedGgcIds.add(ggc.id);
          const ggcSpouses = findSpousesFor(ggc);
          ggcSpouses.forEach(s => processedGgcIds.add(s.id));
          deduplicatedGgc.push(ggc);
        }

        subBranches.push({
          member: gcPrimary,
          spouses: gcSpouses,
          children: deduplicatedGgc,
        });
      }

      // Group subBranches into unionGroups based on spouses
      const unionGroups: BranchUnionGroup[] = [];
      if (branchSpouses.length <= 1) {
        const singleSpouse = branchSpouses[0];
        unionGroups.push({
          spouse: singleSpouse,
          label: singleSpouse
            ? `Children of ${primary.firstName} & ${singleSpouse.firstName}`
            : `Children of ${primary.firstName}`,
          grandchildren: subBranches,
        });
      } else {
        const assignedGcIds = new Set<string>();
        for (const sp of branchSpouses) {
          const unionGcs = subBranches.filter(sb => {
            const m = sb.member;
            return (
              (m.fatherId === primary.id && m.motherId === sp.id) ||
              (m.motherId === primary.id && m.fatherId === sp.id) ||
              (m.fatherId === sp.id && !m.motherId) ||
              (m.motherId === sp.id && !m.fatherId)
            );
          });
          unionGcs.forEach(ug => assignedGcIds.add(ug.member.id));
          unionGroups.push({
            spouse: sp,
            label: `Children with ${sp.firstName}`,
            grandchildren: unionGcs,
          });
        }

        const unassignedGcs = subBranches.filter(sb => !assignedGcIds.has(sb.member.id));
        if (unassignedGcs.length > 0) {
          unionGroups.push({
            spouse: undefined,
            label: `Other Children of ${primary.firstName}`,
            grandchildren: unassignedGcs,
          });
        }
      }

      branches.push({
        id: primary.id,
        child: primary,
        spouses: branchSpouses,
        unionGroups,
        totalBranchMembers:
          1 +
          branchSpouses.length +
          subBranches.reduce(
            (acc, sb) => acc + 1 + sb.spouses.length + sb.children.length,
            0
          ),
      });
    }

    return branches;
  }, [rootCouple, family.members, allFamilies]);

  // Members in Generation > 1 with no parents and no spouse (not considered blood relatives)
  const unlinkedMembers = useMemo(() => {
    return family.members.filter(
      m => m.generation > 1 && !m.fatherId && !m.motherId && getSpouseIds(m).length === 0
    );
  }, [family.members]);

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
            {rootChildrenBranches.map(({ child, spouses, totalBranchMembers }) => {
              const isFocused = focusedBranchId === child.id;
              const name = spouses.length > 0
                ? `${child.firstName} & ${spouses.map(s => s.firstName).join(' & ')}`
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
                          Maximised View: Branch of {activeFocusedBranch.child.firstName}
                          {activeFocusedBranch.spouses.length > 0
                            ? ` & ${activeFocusedBranch.spouses.map(s => s.firstName).join(' & ')}`
                            : ''}
                        </h2>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <FiCornerDownRight style={{ color: 'var(--accent-gold)' }} />
                        Lineage: Child of {rootCouple?.primary.firstName}
                        {rootCouple && rootCouple.spouses.length > 0
                          ? ` & ${rootCouple.spouses.map(s => s.firstName).join(' & ')}`
                          : ' & Ancestors'}{' '}
                        • {activeFocusedBranch.totalBranchMembers} Members in this Branch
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
                      spouses={activeFocusedBranch.spouses}
                      unionGroups={activeFocusedBranch.unionGroups}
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
                          flexWrap: 'wrap',
                          justifyContent: 'center',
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

                        {rootCouple.spouses.map(rootSpouse => {
                          if (!isMemberVisible(rootSpouse)) return null;
                          return (
                            <React.Fragment key={rootSpouse.id}>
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
                                {(rootCouple.primary.marriageDate || rootSpouse.marriageDate) && (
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
                                    title={`Married: ${rootCouple.primary.marriageDate || rootSpouse.marriageDate}${rootCouple.primary.marriagePlace ? ` at ${rootCouple.primary.marriagePlace}` : ''}`}
                                  >
                                    {new Date(rootCouple.primary.marriageDate || rootSpouse.marriageDate!).getFullYear()}
                                  </span>
                                )}
                              </div>

                              <MemberCard
                                member={rootSpouse}
                                allFamilies={allFamilies}
                                currentFamilyId={family.id}
                                onSwitchFamily={onSwitchFamily}
                                isSelected={selectedMemberId === rootSpouse.id}
                                isHighlighted={isMemberHighlighted(rootSpouse)}
                                onClick={() => onSelectMember(rootSpouse.id)}
                              />
                            </React.Fragment>
                          );
                        })}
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
                        {rootChildrenBranches.map(({ id, child, spouses, unionGroups, totalBranchMembers }) => {
                          const childVisible = isMemberVisible(child);
                          const anySpouseVisible = spouses.some(s => isMemberVisible(s));
                          const hasChildren = unionGroups.some(ug => ug.grandchildren.length > 0);

                          if (!childVisible && !anySpouseVisible && !hasChildren) return null;

                          const totalGcs = unionGroups.reduce((acc, ug) => acc + ug.grandchildren.length, 0);

                          return (
                            <div
                              key={child.id}
                              className="branch-container"
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                minWidth: totalGcs > 1 ? `${Math.max(340, totalGcs * 240 + 60)}px` : '320px',
                                maxWidth: '860px',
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
                                  <span>
                                    Branch of {child.firstName}
                                    {spouses.length > 0 ? ` & ${spouses.map(s => s.firstName).join(' & ')}` : ''}
                                  </span>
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
                                spouses={spouses}
                                unionGroups={unionGroups}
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

          {/* ========================================================================= */}
          {/* UNLINKED MEMBERS (Generation > 1 without Father / Mother / Spouse)         */}
          {/* ========================================================================= */}
          {unlinkedMembers.length > 0 && (
            <div
              style={{
                marginTop: '4rem',
                width: '100%',
                maxWidth: '960px',
                padding: '1.75rem',
                borderRadius: '24px',
                background: 'rgba(239, 68, 68, 0.05)',
                border: '1px dashed rgba(239, 68, 68, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.25rem',
                boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    color: '#fca5a5',
                    fontWeight: 700,
                    fontSize: '1rem',
                    marginBottom: '0.35rem',
                  }}
                >
                  <span style={{ fontSize: '1.1rem' }}>⚠️</span>
                  <span>Unlinked Members ({unlinkedMembers.length})</span>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, maxWidth: '680px', lineHeight: 1.5 }}>
                  These members in Generation II+ do not have a Father, Mother, or Spouse linked. They are <strong>not considered family members by blood</strong> without biological parents in the family. Click any member to edit and link their lineage.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.25rem' }}>
                {unlinkedMembers.map(member => (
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
  spouses = [],
  unionGroups = [],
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
  spouses?: FamilyMember[];
  unionGroups: BranchUnionGroup[];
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      {/* Branch Parents / Couple (e.g. Son A + Multi-spouses) */}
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
          flexWrap: 'wrap',
          justifyContent: 'center',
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

        {spouses.map(sp => {
          if (!isMemberVisible(sp)) return null;
          return (
            <React.Fragment key={sp.id}>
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
                {(child.marriageDate || sp.marriageDate) && (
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
                    title={`Married: ${child.marriageDate || sp.marriageDate}${child.marriagePlace ? ` at ${child.marriagePlace}` : ''}`}
                  >
                    {new Date(child.marriageDate || sp.marriageDate!).getFullYear()}
                  </span>
                )}
              </div>

              <MemberCard
                member={sp}
                allFamilies={allFamilies}
                currentFamilyId={currentFamilyId}
                onSwitchFamily={onSwitchFamily}
                isSelected={selectedMemberId === sp.id}
                isHighlighted={isMemberHighlighted(sp)}
                onClick={() => onSelectMember(sp.id)}
              />
            </React.Fragment>
          );
        })}
      </div>

      {/* Children of this Branch grouped by spouse union */}
      {unionGroups.map((ug, ugIdx) => {
        if (ug.grandchildren.length === 0) return null;

        return (
          <div
            key={ug.spouse?.id || `unassigned-${ugIdx}`}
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
                height: isMaximised ? '2.5rem' : '1.75rem',
                width: '2px',
                background: 'linear-gradient(to bottom, rgba(56, 189, 248, 0.6), rgba(244, 63, 94, 0.6))',
              }}
            />

            <div
              style={{
                fontSize: '0.74rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                fontWeight: 700,
                color: ug.spouse ? '#fbcfe8' : 'var(--text-secondary)',
                marginBottom: '1rem',
                background: ug.spouse ? 'rgba(244, 63, 94, 0.12)' : 'rgba(0,0,0,0.35)',
                padding: '0.35rem 0.95rem',
                borderRadius: '14px',
                border: ug.spouse ? '1px solid rgba(244, 63, 94, 0.35)' : '1px solid rgba(255,255,255,0.06)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <span>{ug.spouse ? '🌿' : '🌱'}</span>
              <span>{ug.label} ({ug.grandchildren.length})</span>
            </div>

            {/* Row of Children */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: isMaximised ? '2.5rem' : '1.5rem',
                width: '100%',
              }}
            >
              {ug.grandchildren.map(({ member: gcMember, spouses: gcSpouses, children: greatGrandchildren }) => {
                const gcVisible = isMemberVisible(gcMember);
                const anyGcSpouseVisible = gcSpouses.some(s => isMemberVisible(s));

                if (!gcVisible && !anyGcSpouseVisible) return null;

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
                    {/* Child (or couple with all spouses if married) */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        background: gcSpouses.length > 0 ? 'rgba(0,0,0,0.3)' : 'transparent',
                        padding: gcSpouses.length > 0 ? '0.6rem 0.85rem' : '0',
                        borderRadius: '16px',
                        border: gcSpouses.length > 0 ? '1px dashed rgba(255,255,255,0.12)' : 'none',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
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

                      {gcSpouses.map(gcSpouse => {
                        if (!isMemberVisible(gcSpouse)) return null;
                        return (
                          <React.Fragment key={gcSpouse.id}>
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
                          </React.Fragment>
                        );
                      })}
                    </div>

                    {/* Great-Grandchildren */}
                    {greatGrandchildren.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.4rem',
                          marginTop: '0.25rem',
                        }}
                      >
                        <div
                          style={{
                            height: '1rem',
                            width: '2px',
                            background: 'rgba(56, 189, 248, 0.4)',
                          }}
                        />
                        <div
                          style={{
                            fontSize: '0.64rem',
                            color: 'var(--text-secondary)',
                            background: 'rgba(0,0,0,0.3)',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '8px',
                          }}
                        >
                          Generation IV ({greatGrandchildren.length})
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center' }}>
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
        );
      })}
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
    const sIds = getSpouseIds(member);
    if (sIds.length === 0 || !allFamilies || allFamilies.length === 0) return null;
    for (const f of allFamilies) {
      if (f.id !== currentFamilyId) {
        for (const sId of sIds) {
          const found = f.members.find(m => m.id === sId);
          if (found) {
            return { spouse: found, spouseFamily: f };
          }
        }
      }
    }
    return null;
  }, [member, allFamilies, currentFamilyId]);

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
      {/* Top badges: Gender, Kinship / Blood status, Living */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.55rem', gap: '0.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <span
            className={isMale ? 'gender-badge-male' : isFemale ? 'gender-badge-female' : ''}
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              padding: '0.18rem 0.45rem',
              borderRadius: '8px',
              textTransform: 'uppercase',
            }}
          >
            {isMale ? '♂ Male' : isFemale ? '♀ Female' : 'Other'}
          </span>

          {/* KINSHIP / BLOOD STATUS BADGE */}
          {member.generation === 1 ? (
            <span
              style={{
                fontSize: '0.64rem',
                fontWeight: 700,
                padding: '0.15rem 0.45rem',
                borderRadius: '8px',
                background: 'rgba(245, 158, 11, 0.2)',
                color: '#fef08a',
                border: '1px solid rgba(245, 158, 11, 0.4)',
              }}
              title="Generation 1 Founding Elder"
            >
              👑 Gen 1 Elder
            </span>
          ) : member.isAdopted ? (
            <span className="adopted-badge" title="Adopted into the family">
              🌿 Adopted
            </span>
          ) : (member.fatherId || member.motherId) ? (
            <span
              style={{
                fontSize: '0.64rem',
                fontWeight: 700,
                padding: '0.15rem 0.45rem',
                borderRadius: '8px',
                background: 'rgba(56, 189, 248, 0.18)',
                color: '#7dd3fc',
                border: '1px solid rgba(56, 189, 248, 0.35)',
              }}
              title="Family member by blood lineage"
            >
              🧬 Blood
            </span>
          ) : getSpouseIds(member).length > 0 ? (
            <span
              style={{
                fontSize: '0.64rem',
                fontWeight: 700,
                padding: '0.15rem 0.45rem',
                borderRadius: '8px',
                background: 'rgba(244, 63, 94, 0.18)',
                color: '#fbcfe8',
                border: '1px solid rgba(244, 63, 94, 0.35)',
              }}
              title={
                getSpouseIds(member).length > 1
                  ? `Family member by marriage (${getSpouseIds(member).length} partners)`
                  : 'Family member by marriage (Spouse / Partner)'
              }
            >
              💍 In-Law
            </span>
          ) : (
            <span
              style={{
                fontSize: '0.64rem',
                fontWeight: 700,
                padding: '0.15rem 0.45rem',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.2)',
                color: '#fca5a5',
                border: '1px solid rgba(239, 68, 68, 0.4)',
              }}
              title="Not considered family member by blood without father, mother, or spouse"
            >
              ⚠️ Unlinked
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

