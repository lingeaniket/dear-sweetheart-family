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
  FiVolume2,
  FiMapPin,
  FiExternalLink,
} from 'react-icons/fi';
import { speakMarathi } from '@/lib/speech';

export interface TreeNode {
  id: string;
  primary: FamilyMember;
  spouses: FamilyMember[];
  children: TreeNode[];
  generation: number;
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
  const [viewMode, setViewMode] = useState<'tree' | 'tiers'>('tree');

  // Helper to resolve all spouses in current family or across any other family
  const findSpousesFor = (member: FamilyMember): FamilyMember[] => {
    const ids = getSpouseIds(member);
    if (ids.length === 0) return [];
    const foundMembers: FamilyMember[] = [];
    const idSet = new Set(ids);
    const effectiveFamilies = allFamilies.length > 0 ? allFamilies : [family];

    for (const id of idSet) {
      const same = family.members.find(m => m.id === id);
      if (same) {
        foundMembers.push(same);
        continue;
      }
      for (const f of effectiveFamilies) {
        const found = f.members.find(m => m.id === id);
        if (found) {
          foundMembers.push(found);
          break;
        }
      }
    }
    return foundMembers;
  };

  // Build recursive pedigree tree hierarchy
  const { treeRoots, unlinkedMembers } = useMemo(() => {
    const members = family.members || [];
    if (members.length === 0) return { treeRoots: [], unlinkedMembers: [] };

    const visitedMemberIds = new Set<string>();

    // 1. Identify Root Candidates (Gen 1 or members without parents in tree)
    const gen1 = members.filter(m => m.generation === 1);
    const candidateRoots = gen1.length > 0
      ? gen1
      : members.filter(m => !m.fatherId && !m.motherId);

    // Group roots into couple units
    const roots: TreeNode[] = [];

    // Helper to recursively build child branches
    const buildSubTree = (
      primary: FamilyMember,
      spouses: FamilyMember[],
      currentGen: number
    ): TreeNode => {
      const coupleIds = new Set<string>([primary.id, ...spouses.map(s => s.id)]);

      // Find direct children of this couple in the family
      const rawChildren = members.filter(m => {
        if (coupleIds.has(m.id)) return false;
        if (visitedMemberIds.has(m.id)) return false;
        return Boolean(
          (m.fatherId && coupleIds.has(m.fatherId)) ||
          (m.motherId && coupleIds.has(m.motherId))
        );
      });

      // Sort children chronologically by birthDate (if present)
      rawChildren.sort((a, b) => {
        if (a.birthDate && b.birthDate) {
          return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
        }
        return (a.generation || currentGen + 1) - (b.generation || currentGen + 1);
      });

      const childrenNodes: TreeNode[] = [];

      for (const child of rawChildren) {
        if (visitedMemberIds.has(child.id)) continue;

        let childPrimary = child;
        let childSpouses = findSpousesFor(child);

        // Mark both primary and spouses as visited
        visitedMemberIds.add(childPrimary.id);
        childSpouses.forEach(s => visitedMemberIds.add(s.id));

        const sub = buildSubTree(
          childPrimary,
          childSpouses,
          child.generation || currentGen + 1
        );
        childrenNodes.push(sub);
      }

      return {
        id: primary.id,
        primary,
        spouses,
        children: childrenNodes,
        generation: currentGen,
      };
    };

    // Build tree starting from root couples
    for (const rootMember of candidateRoots) {
      if (visitedMemberIds.has(rootMember.id)) continue;

      let primary = rootMember;
      let rootSpouses = findSpousesFor(rootMember);

      // If rootMember is female and married to a male root candidate, place male first as primary patriarch
      const maleRootPartner = rootSpouses.find(
        s => s.gender === 'male' && candidateRoots.some(cr => cr.id === s.id)
      );
      if (rootMember.gender === 'female' && maleRootPartner) {
        primary = maleRootPartner;
        rootSpouses = [rootMember, ...rootSpouses.filter(s => s.id !== maleRootPartner.id)];
      }

      visitedMemberIds.add(primary.id);
      rootSpouses.forEach(s => visitedMemberIds.add(s.id));

      const tree = buildSubTree(primary, rootSpouses, 1);
      roots.push(tree);
    }

    // Members in Generation > 1 with no parents and no spouses
    const unlinked = members.filter(
      m => m.generation > 1 && !m.fatherId && !m.motherId && getSpouseIds(m).length === 0
    );

    return { treeRoots: roots, unlinkedMembers: unlinked };
  }, [family.members, allFamilies]);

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
    setZoom(prev => Math.min(Math.max(0.5, prev + delta), 1.5));
  };

  const resetZoom = () => setZoom(1);

  const isMemberHighlighted = (m: FamilyMember) => {
    if (!searchQuery.trim()) return false;
    const q = searchQuery.toLowerCase();
    const fullName = `${m.firstName} ${m.lastName} ${m.marathiName || ''} ${m.maidenName || ''}`.toLowerCase();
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

        {/* View Mode Toggle: Lineage Tree vs Generational Tiers */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(0,0,0,0.3)', padding: '0.25rem', borderRadius: '10px' }}>
          <button
            onClick={() => setViewMode('tree')}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem 0.85rem',
              fontSize: '0.82rem',
              borderRadius: '8px',
              gap: '0.4rem',
              background: viewMode === 'tree' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(56, 189, 248, 0.2))' : 'transparent',
              borderColor: viewMode === 'tree' ? 'var(--accent-gold)' : 'transparent',
              color: viewMode === 'tree' ? '#fef08a' : 'var(--text-secondary)',
              fontWeight: viewMode === 'tree' ? 700 : 500,
            }}
            title="Show connected tree mapping: father-mother -> children couples"
          >
            <FiGitBranch /> 🌳 Lineage Tree View
          </button>
          <button
            onClick={() => setViewMode('tiers')}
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
            <FiLayers /> 📑 Generation Tiers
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

      {/* Legend Bar: Male, Female, Adopted, Couple, Blood vs In-Law */}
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
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '6px', background: 'rgba(56, 189, 248, 0.18)', color: '#7dd3fc', border: '1px solid rgba(56, 189, 248, 0.35)' }}>🧬 Blood</span>
          <strong>Family by Blood</strong>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '6px', background: 'rgba(244, 63, 94, 0.18)', color: '#fbcfe8', border: '1px solid rgba(244, 63, 94, 0.35)' }}>💍 In-Law</span>
          <strong>Partner / Spouse</strong>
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
            gap: '3rem',
            minWidth: 'fit-content',
            paddingBottom: '2.5rem',
          }}
        >
          {/* ========================================================================= */}
          {/* MODE 1: CONNECTED LINEAGE TREE (Pedigree Chart)                           */}
          {/* ========================================================================= */}
          {viewMode === 'tree' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '4rem' }}>
              {treeRoots.length > 0 ? (
                treeRoots.map(rootNode => (
                  <PedigreeTreeNode
                    key={rootNode.id}
                    node={rootNode}
                    allFamilies={allFamilies}
                    currentFamilyId={family.id}
                    onSwitchFamily={onSwitchFamily}
                    selectedMemberId={selectedMemberId}
                    onSelectMember={onSelectMember}
                    genderFilter={genderFilter}
                    isMemberHighlighted={isMemberHighlighted}
                  />
                ))
              ) : (
                <div style={{ color: 'var(--text-secondary)', padding: '2rem', textAlign: 'center' }}>
                  No members found in this tree. Click &quot;Add Member&quot; to begin building your family tree.
                </div>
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
                        <MemberCard
                          key={member.id}
                          member={member}
                          allFamilies={allFamilies}
                          currentFamilyId={family.id}
                          onSwitchFamily={onSwitchFamily}
                          isSelected={selectedMemberId === member.id}
                          isHighlighted={isMemberHighlighted(member)}
                          genderFilter={genderFilter}
                          onClick={() => onSelectMember(member.id)}
                        />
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
                marginTop: '3rem',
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
                  These members in Generation II+ do not have a Father, Mother, or Spouse linked. They are <strong>not considered family members by blood</strong> without parents in the family. Click any member to edit and link their lineage.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.25rem' }}>
                {unlinkedMembers.map(member => (
                  <MemberCard
                    key={member.id}
                    member={member}
                    allFamilies={allFamilies}
                    currentFamilyId={family.id}
                    onSwitchFamily={onSwitchFamily}
                    isSelected={selectedMemberId === member.id}
                    isHighlighted={isMemberHighlighted(member)}
                    genderFilter={genderFilter}
                    onClick={() => onSelectMember(member.id)}
                  />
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
// Recursive Pedigree Tree Node Component
// Renders couple side-by-side, vertical stem down, and horizontal branch to children
// ----------------------------------------------------------------------
function PedigreeTreeNode({
  node,
  allFamilies = [],
  currentFamilyId,
  onSwitchFamily,
  selectedMemberId,
  onSelectMember,
  genderFilter,
  isMemberHighlighted,
}: {
  node: TreeNode;
  allFamilies?: Family[];
  currentFamilyId?: string;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
  selectedMemberId: string | null;
  onSelectMember: (id: string) => void;
  genderFilter: 'all' | 'male' | 'female';
  isMemberHighlighted: (m: FamilyMember) => boolean;
}) {
  const { primary, spouses, children, generation } = node;
  const hasChildren = children && children.length > 0;
  const isRoot = generation === 1;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
      }}
    >
      {/* Root Generation Header Pill (only on root) */}
      {isRoot && (
        <div className="generation-header-pill" style={{ marginBottom: '1.1rem' }}>
          <span>👑</span>
          <span>Root Patriarch & Matriarch (Generation I)</span>
        </div>
      )}

      {/* Couple Unit: Primary Member ── ⚭ ── Spouse(s) */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.85rem',
          background: isRoot
            ? 'rgba(245, 158, 11, 0.08)'
            : spouses.length > 0
            ? 'rgba(0, 0, 0, 0.4)'
            : 'transparent',
          padding: isRoot
            ? '0.85rem 1.25rem'
            : spouses.length > 0
            ? '0.65rem 0.95rem'
            : '0',
          borderRadius: '22px',
          border: isRoot
            ? '1px solid rgba(245, 158, 11, 0.35)'
            : spouses.length > 0
            ? '1px solid rgba(255, 255, 255, 0.12)'
            : 'none',
          boxShadow: isRoot
            ? '0 10px 30px rgba(245, 158, 11, 0.12)'
            : spouses.length > 0
            ? '0 8px 24px rgba(0,0,0,0.3)'
            : 'none',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Primary Member */}
        <MemberCard
          member={primary}
          allFamilies={allFamilies}
          currentFamilyId={currentFamilyId}
          onSwitchFamily={onSwitchFamily}
          isSelected={selectedMemberId === primary.id}
          isHighlighted={isMemberHighlighted(primary)}
          genderFilter={genderFilter}
          onClick={() => onSelectMember(primary.id)}
        />

        {/* Spouses side-by-side with Marriage Heart Badge */}
        {spouses.map(spouse => (
          <React.Fragment key={spouse.id}>
            {/* Marriage Connection Icon & Wedding Year */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 0.1rem',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: 'rgba(244, 63, 94, 0.2)',
                  border: '1px solid rgba(244, 63, 94, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fb7185',
                  fontSize: '0.85rem',
                  boxShadow: '0 0 10px rgba(244, 63, 94, 0.3)',
                }}
                title="Married Couple"
              >
                <FiHeart />
              </div>
              <span style={{ fontSize: '0.64rem', color: '#fb7185', marginTop: '2px', fontWeight: 700 }}>
                ⚭
              </span>
              {(primary.marriageDate || spouse.marriageDate) && (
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
                  title={`Married: ${primary.marriageDate || spouse.marriageDate}${primary.marriagePlace ? ` at ${primary.marriagePlace}` : ''}`}
                >
                  {new Date(primary.marriageDate || spouse.marriageDate!).getFullYear()}
                </span>
              )}
            </div>

            {/* Spouse Member Card */}
            <MemberCard
              member={spouse}
              allFamilies={allFamilies}
              currentFamilyId={currentFamilyId}
              onSwitchFamily={onSwitchFamily}
              isSelected={selectedMemberId === spouse.id}
              isHighlighted={isMemberHighlighted(spouse)}
              genderFilter={genderFilter}
              onClick={() => onSelectMember(spouse.id)}
            />
          </React.Fragment>
        ))}
      </div>

      {/* Children Section: Vertical stem down + Horizontal branch bar + Child columns */}
      {hasChildren && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {/* Vertical Stem dropping down from center of couple */}
          <div
            style={{
              width: '2px',
              height: '28px',
              background: 'linear-gradient(to bottom, rgba(245, 158, 11, 0.7), rgba(56, 189, 248, 0.7))',
              boxShadow: '0 0 8px rgba(245, 158, 11, 0.35)',
            }}
          />

          {/* Row of Children */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start',
              width: '100%',
            }}
          >
            {children.map((childNode, idx) => {
              const numChildren = children.length;

              return (
                <div
                  key={childNode.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: '0 1.25rem', // Clean sibling branch spacing
                    position: 'relative',
                  }}
                >
                  {/* Elbow connector lines above child */}
                  {numChildren === 1 ? (
                    // Single child: straight vertical drop line
                    <div
                      style={{
                        width: '2px',
                        height: '26px',
                        background: 'rgba(56, 189, 248, 0.7)',
                        boxShadow: '0 0 6px rgba(56, 189, 248, 0.35)',
                        marginBottom: '0.4rem',
                      }}
                    />
                  ) : (
                    // Multiple children: seamless horizontal fork bar + drop line
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '26px',
                        marginBottom: '0.4rem',
                      }}
                    >
                      {/* Horizontal bar segment */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: idx === 0 ? '50%' : 0,
                          right: idx === numChildren - 1 ? '50%' : 0,
                          height: '2px',
                          background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.8), rgba(244, 63, 94, 0.8))',
                          boxShadow: '0 0 8px rgba(56, 189, 248, 0.4)',
                        }}
                      />

                      {/* Vertical drop line down into child */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          bottom: 0,
                          left: '50%',
                          width: '2px',
                          transform: 'translateX(-50%)',
                          background: 'rgba(56, 189, 248, 0.75)',
                          boxShadow: '0 0 6px rgba(56, 189, 248, 0.35)',
                        }}
                      />
                    </div>
                  )}

                  {/* Recursively render child unit and their descendants */}
                  <PedigreeTreeNode
                    node={childNode}
                    allFamilies={allFamilies}
                    currentFamilyId={currentFamilyId}
                    onSwitchFamily={onSwitchFamily}
                    selectedMemberId={selectedMemberId}
                    onSelectMember={onSelectMember}
                    genderFilter={genderFilter}
                    isMemberHighlighted={isMemberHighlighted}
                  />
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
// Individual Member Card (Compact, Typography-first with Marathi Voice)
// ----------------------------------------------------------------------
function MemberCard({
  member,
  allFamilies = [],
  currentFamilyId,
  onSwitchFamily,
  isSelected,
  isHighlighted,
  genderFilter,
  onClick,
}: {
  member: FamilyMember;
  allFamilies?: Family[];
  currentFamilyId?: string;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
  isSelected: boolean;
  isHighlighted: boolean;
  genderFilter: 'all' | 'male' | 'female';
  onClick: () => void;
}) {
  const isMale = member.gender === 'male';
  const isFemale = member.gender === 'female';

  // Dim card if gender filter does not match (maintains tree line integrity)
  const isDimmed = genderFilter !== 'all' && member.gender !== genderFilter;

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
        padding: '0.85rem 0.95rem',
        borderRadius: '16px',
        width: '205px',
        cursor: 'pointer',
        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
        outline: isSelected ? '2px solid var(--accent-gold)' : 'none',
        boxShadow: isSelected
          ? '0 0 25px rgba(245, 158, 11, 0.6), 0 10px 30px rgba(0,0,0,0.5)'
          : undefined,
        transform: isSelected ? 'translateY(-4px) scale(1.03)' : undefined,
        opacity: isDimmed ? 0.25 : 1,
        filter: isDimmed ? 'grayscale(80%)' : 'none',
      }}
    >
      {/* Top badges: Gender, Kinship / Blood status, Living */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', gap: '0.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
          <span
            className={isMale ? 'gender-badge-male' : isFemale ? 'gender-badge-female' : ''}
            style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              padding: '0.15rem 0.4rem',
              borderRadius: '7px',
              textTransform: 'uppercase',
            }}
          >
            {isMale ? '♂ Male' : isFemale ? '♀ Female' : 'Other'}
          </span>

          {/* KINSHIP / BLOOD STATUS BADGE */}
          {member.generation === 1 ? (
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                padding: '0.12rem 0.4rem',
                borderRadius: '7px',
                background: 'rgba(245, 158, 11, 0.2)',
                color: '#fef08a',
                border: '1px solid rgba(245, 158, 11, 0.4)',
              }}
              title="Generation 1 Founding Elder"
            >
              👑 Gen 1
            </span>
          ) : member.isAdopted ? (
            <span className="adopted-badge" style={{ padding: '0.12rem 0.4rem', fontSize: '0.62rem' }} title="Adopted into the family">
              🌿 Adopted
            </span>
          ) : (member.fatherId || member.motherId) ? (
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                padding: '0.12rem 0.4rem',
                borderRadius: '7px',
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
                fontSize: '0.62rem',
                fontWeight: 700,
                padding: '0.12rem 0.4rem',
                borderRadius: '7px',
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
                fontSize: '0.62rem',
                fontWeight: 700,
                padding: '0.12rem 0.4rem',
                borderRadius: '7px',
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
            gap: '0.25rem',
            fontSize: '0.66rem',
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
      <div style={{ marginBottom: '0.35rem' }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: '0.96rem',
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            lineHeight: 1.25,
          }}
        >
          {member.firstName} {member.lastName}
        </div>

        {/* Maiden Name (if available) */}
        {!crossFamilySpouseInfo && (member.maidenSurname || member.maidenName) && (
          <div
            style={{
              fontSize: '0.7rem',
              color: '#f472b6',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.2rem',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '0.1rem',
            }}
            title={`माहेरचे नाव: ${member.maidenFatherName ? member.maidenFatherName + ' ' : ''}${member.maidenSurname || member.maidenName}`}
          >
            <span>माहेर:</span>
            <span>{member.maidenFatherName ? `${member.maidenFatherName} ` : ''}{member.maidenSurname || member.maidenName}</span>
          </div>
        )}
      </div>

      {/* Cross-Family Spouse Link Button */}
      {crossFamilySpouseInfo && (
        <div style={{ marginBottom: '0.45rem' }}>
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
              padding: '0.32rem 0.45rem',
              fontSize: '0.68rem',
              borderRadius: '7px',
              gap: '0.25rem',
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
            <FiExternalLink style={{ fontSize: '0.75rem', flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              🌿 {crossFamilySpouseInfo.spouseFamily.name.replace(/^The\s+/, '').split(' ')[0]} Tree →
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
          marginBottom: '0.45rem',
          padding: '0.3rem 0.55rem',
          borderRadius: '9px',
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.88rem',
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
            width: '24px',
            height: '24px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '0.8rem',
            marginLeft: '0.35rem',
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
            fontSize: '0.68rem',
            color: '#fb7185',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            marginBottom: '0.2rem',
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
            fontSize: '0.68rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            marginBottom: '0.2rem',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          <FiMapPin style={{ flexShrink: 0, color: 'var(--accent-gold)', opacity: 0.85, fontSize: '0.72rem' }} />
          <span>{member.birthPlace}</span>
        </div>
      )}

      {/* Profession */}
      {member.occupation && (
        <div
          style={{
            fontSize: '0.68rem',
            color: 'var(--text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            marginBottom: '0.2rem',
          }}
        >
          <FiBriefcase style={{ flexShrink: 0, opacity: 0.7, fontSize: '0.72rem' }} />
          <span>{member.occupation}</span>
        </div>
      )}

      {/* Birth / Death Year */}
      <div
        style={{
          fontSize: '0.66rem',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.3rem',
        }}
      >
        <FiCalendar style={{ flexShrink: 0, opacity: 0.7, fontSize: '0.72rem' }} />
        <span>
          {member.birthDate ? new Date(member.birthDate).getFullYear() : 'Unknown'}
          {member.deathDate ? ` - ${new Date(member.deathDate).getFullYear()}` : ''}
        </span>
      </div>
    </div>
  );
}
