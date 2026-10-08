'use client';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Family,
  FamilyMember,
  getSpouseIds,
  getKinshipInFamily,
  isCrossCousinMarriage,
  getCrossCousinMarathiLabel,
  checkBrothersMarriedToSisters,
} from '@/lib/types';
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
  intraSpouses?: FamilyMember[];
  children: TreeNode[];
  generation: number;
}

export interface IntraMarriage {
  id: string;
  person1Id: string;
  person2Id: string;
  marriageDate?: string;
  marriagePlace?: string;
  isCrossCousin: boolean;
  cousinLabel?: string;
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
  const treeContainerRef = useRef<HTMLDivElement>(null);
  const [intraLines, setIntraLines] = useState<Array<{
    id: string;
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    dropY: number;
    label: string;
    year?: string;
  }>>([]);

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
  const { treeRoots, unlinkedMembers, allAvailableMembers, intraMarriages } = useMemo(() => {
    const members = family.members || [];
    if (members.length === 0) return { treeRoots: [], unlinkedMembers: [], allAvailableMembers: [], intraMarriages: [] };

    // Pool all members across all families for cross-family descendant finding
    const allPool = allFamilies.length > 0 ? allFamilies.flatMap(f => f.members) : members;

    // Track which members have been rendered as primary descent nodes (prevents duplicate primary stems)
    const visitedAsPrimaryIds = new Set<string>();

    // Collect intra-tree marriages (e.g. cross-cousin marriage between Rohan & Rhea)
    const intraMarriagesList: IntraMarriage[] = [];
    const recordedPairs = new Set<string>();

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
      candidateSpouses: FamilyMember[],
      currentGen: number
    ): TreeNode => {
      // Separate external spouses from intra-tree spouses (who have their own blood descent line)
      const inlineSpouses: FamilyMember[] = [];
      const intraSpouses: FamilyMember[] = [];

      for (const sp of candidateSpouses) {
        // If spouse has parents in the tree, they have their own place in the tree
        // and should NOT be rendered as a duplicate card!
        const hasOwnParentsInTree = Boolean(
          (sp.fatherId && allPool.some(p => p.id === sp.fatherId)) ||
          (sp.motherId && allPool.some(p => p.id === sp.motherId))
        );

        if (hasOwnParentsInTree) {
          intraSpouses.push(sp);
          const pairKey = [primary.id, sp.id].sort().join('_');
          if (!recordedPairs.has(pairKey)) {
            recordedPairs.add(pairKey);
            intraMarriagesList.push({
              id: pairKey,
              person1Id: primary.id,
              person2Id: sp.id,
              marriageDate: primary.marriageDate || sp.marriageDate,
              marriagePlace: primary.marriagePlace || sp.marriagePlace,
              isCrossCousin: isCrossCousinMarriage(primary, sp, allPool),
              cousinLabel: getCrossCousinMarathiLabel(sp),
            });
          }
        } else {
          inlineSpouses.push(sp);
        }
      }

      // Couple IDs includes BOTH inline and intra-tree spouses so all descendants are found
      const coupleIds = new Set<string>([primary.id, ...candidateSpouses.map(s => s.id)]);

      // Requirement 3: Find direct children of this couple across all members pool,
      // so children of daughters married to other families (and vice versa) are visible in both families!
      const rawChildren = allPool.filter(m => {
        if (coupleIds.has(m.id)) return false;
        if (visitedAsPrimaryIds.has(m.id)) return false;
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
        if (visitedAsPrimaryIds.has(child.id)) continue;

        let childPrimary = child;
        let childSpouses = findSpousesFor(child);

        // Mark primary child as visited so it doesn't duplicate in primary lineage
        visitedAsPrimaryIds.add(childPrimary.id);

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
        spouses: inlineSpouses,
        intraSpouses,
        children: childrenNodes,
        generation: currentGen,
      };
    };

    // Build tree starting from root couples
    for (const rootMember of candidateRoots) {
      if (visitedAsPrimaryIds.has(rootMember.id)) continue;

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

      visitedAsPrimaryIds.add(primary.id);

      const tree = buildSubTree(primary, rootSpouses, 1);
      roots.push(tree);
    }

    // Members in Generation > 1 with no parents and no spouses
    const unlinked = members.filter(
      m => m.generation > 1 && !m.fatherId && !m.motherId && getSpouseIds(m).length === 0
    );

    return {
      treeRoots: roots,
      unlinkedMembers: unlinked,
      allAvailableMembers: allPool,
      intraMarriages: intraMarriagesList,
    };
  }, [family.members, family.id, allFamilies]);

  // Group members by generation for "tiers" view mode (includes visible cross-family descendants)
  const generationGroups = useMemo(() => {
    const groups: { [key: number]: FamilyMember[] } = {};
    const familyMemberIds = new Set(family.members.map(m => m.id));

    // Include native family members as well as blood descendants of daughters/sons
    const visibleMembers = allAvailableMembers.filter(m => {
      if (familyMemberIds.has(m.id)) return true;
      const kinship = getKinshipInFamily(m, family.id, allFamilies);
      return kinship === 'blood' || kinship === 'founder' || kinship === 'adopted';
    });

    visibleMembers.forEach(m => {
      const gen = m.generation || 1;
      if (!groups[gen]) groups[gen] = [];
      if (!groups[gen].some(ex => ex.id === m.id)) {
        groups[gen].push(m);
      }
    });

    return Object.keys(groups)
      .map(k => Number(k))
      .sort((a, b) => a - b)
      .map(gen => ({
        generation: gen,
        members: groups[gen],
      }));
  }, [family.members, family.id, allFamilies, allAvailableMembers]);

  // Requirement 4: Expanded to 6 full generations
  const generationNames: { [key: number]: string } = {
    1: 'Generation I • Founders & Patriarchs (पहिली पिढी)',
    2: 'Generation II • Lineage Heirs & Partners (दुसरी पिढी)',
    3: 'Generation III • Successors & Innovators (तिसरी पिढी)',
    4: 'Generation IV • The Rising Generation (चौथी पिढी)',
    5: 'Generation V • Fifth Generation Lineage (पाचवी पिढी)',
    6: 'Generation VI • Sixth Generation Heirs (सहावी पिढी)',
  };

  // Requirement 1 & User feedback: Connect intra-tree marriages (e.g. cross-cousin unions) with SVG lines
  // instead of rendering duplicate cards
  useEffect(() => {
    if (!treeContainerRef.current || viewMode !== 'tree' || !intraMarriages || intraMarriages.length === 0) {
      setIntraLines([]);
      return;
    }

    const calculateLines = () => {
      const container = treeContainerRef.current;
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const lines: any[] = [];

      for (const im of intraMarriages) {
        const el1 = container.querySelector(`[data-member-id="${im.person1Id}"]`) as HTMLElement;
        const el2 = container.querySelector(`[data-member-id="${im.person2Id}"]`) as HTMLElement;

        if (el1 && el2) {
          const r1 = el1.getBoundingClientRect();
          const r2 = el2.getBoundingClientRect();

          // Calculate unscaled coordinates inside the container
          const startX = (r1.left - containerRect.left + r1.width / 2) / zoom;
          const startY = (r1.top - containerRect.top + r1.height) / zoom;
          const endX = (r2.left - containerRect.left + r2.width / 2) / zoom;
          const endY = (r2.top - containerRect.top + r2.height) / zoom;

          // Drop line below the lowest card in the row so it doesn't cross other cards
          const dropY = Math.max(startY, endY) + 38;

          lines.push({
            id: im.id,
            startX,
            startY,
            endX,
            endY,
            dropY,
            label: im.isCrossCousin ? `⚭ ${im.cousinLabel || 'मामे-भाचे नाते'}` : '⚭ Married',
            year: im.marriageDate ? new Date(im.marriageDate).getFullYear().toString() : undefined,
          });
        }
      }
      setIntraLines(lines);
    };

    const timer = setTimeout(calculateLines, 80);
    window.addEventListener('resize', calculateLines);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', calculateLines);
    };
  }, [treeRoots, intraMarriages, zoom, viewMode]);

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
          <span className="adopted-badge" style={{ padding: '0.1rem 0.45rem', background: 'rgba(16, 185, 129, 0.25)', border: '1px solid rgba(16, 185, 129, 0.55)', color: '#6ee7b7' }}>🌱 Biological Parents</span>
          <strong>Original Parents Tile</strong>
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
          ref={treeContainerRef}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 0.2s ease-out',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '3rem',
            minWidth: 'fit-content',
            paddingBottom: '3.5rem',
            position: 'relative',
          }}
        >
          {/* SVG Overlay for Intra-Tree Marriages (e.g. Cross-Cousin Union between Rohan & Rhea) */}
          {viewMode === 'tree' && intraLines.length > 0 && (
            <svg
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 6,
                overflow: 'visible',
              }}
            >
              <defs>
                <linearGradient id="intraMarriageGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#fb7185" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              {intraLines.map(line => {
                const pathD = `M ${line.startX} ${line.startY} L ${line.startX} ${line.dropY} L ${line.endX} ${line.dropY} L ${line.endX} ${line.endY}`;
                const midX = (line.startX + line.endX) / 2;
                const midY = line.dropY;

                return (
                  <g key={line.id}>
                    {/* Glowing shadow blur */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke="rgba(244, 63, 94, 0.35)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Main decorative connection line */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke="url(#intraMarriageGrad)"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Connection Dots on cards */}
                    <circle cx={line.startX} cy={line.startY} r="4" fill="#fb7185" />
                    <circle cx={line.endX} cy={line.endY} r="4" fill="#f472b6" />
                    {/* Marriage Indicator Badge in the middle */}
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x="-85"
                        y="-13"
                        width="170"
                        height="26"
                        rx="13"
                        fill="rgba(15, 23, 42, 0.95)"
                        stroke="#fb7185"
                        strokeWidth="1.5"
                        filter="drop-shadow(0 4px 12px rgba(244, 63, 94, 0.45))"
                      />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#fbcfe8"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="sans-serif"
                      >
                        {line.label} {line.year ? `• ${line.year}` : ''}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          )}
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
                      {genGroup.members.map(member => {
                        const origParents = getAvailableOriginalParents(member, allFamilies);
                        return (
                          <div key={member.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem' }}>
                            {origParents.hasAny && (
                              <>
                                <OriginalParentsTile
                                  member={member}
                                  parentsInfo={origParents}
                                  selectedMemberId={selectedMemberId}
                                  onSelectMember={onSelectMember}
                                  onSwitchFamily={onSwitchFamily}
                                />
                                <BiologicalConnector member={member} />
                              </>
                            )}
                            <MemberCard
                              member={member}
                              allFamilies={allFamilies}
                              currentFamilyId={family.id}
                              onSwitchFamily={onSwitchFamily}
                              isSelected={selectedMemberId === member.id}
                              isHighlighted={isMemberHighlighted(member)}
                              genderFilter={genderFilter}
                              onClick={() => onSelectMember(member.id)}
                            />
                          </div>
                        );
                      })}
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
// Linked Spouse Card (Symmetric, 205px wide glassmorphic card for intra-tree spouses)
// ----------------------------------------------------------------------
function LinkedSpouseCard({
  member,
  partner,
  allFamilies = [],
  currentFamilyId,
  onSwitchFamily,
  isSelected,
  isHighlighted,
  genderFilter,
  onClick,
}: {
  member: FamilyMember;
  partner: FamilyMember;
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
  const allPool = useMemo(() => {
    return allFamilies.length > 0 ? allFamilies.flatMap(f => f.members) : [member, partner];
  }, [allFamilies, member, partner]);

  const isCrossCousin = useMemo(() => {
    return isCrossCousinMarriage(partner, member, allPool);
  }, [partner, member, allPool]);

  const cousinLabel = getCrossCousinMarathiLabel(member);
  const isDimmed = genderFilter !== 'all' && member.gender !== genderFilter;

  const cardClass = isMale
    ? 'member-card-male'
    : isFemale
    ? 'member-card-female'
    : 'member-card-other';

  return (
    <div
      data-linked-spouse-id={member.id}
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
          : '0 8px 20px rgba(0,0,0,0.25)',
        transform: isSelected ? 'translateY(-4px) scale(1.03)' : undefined,
        opacity: isDimmed ? 0.25 : 1,
        filter: isDimmed ? 'grayscale(80%)' : 'none',
        border: '1px solid rgba(244, 63, 94, 0.45)',
      }}
    >
      {/* Top badges: Gender, Cross-Cousin / In-Tree Badge, Living */}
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

          {isCrossCousin ? (
            <span
              style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                padding: '0.12rem 0.4rem',
                borderRadius: '7px',
                background: 'rgba(244, 63, 94, 0.22)',
                color: '#f472b6',
                border: '1px solid rgba(244, 63, 94, 0.45)',
              }}
              title={`Cross-Cousin Marriage (${cousinLabel})`}
            >
              {cousinLabel}
            </span>
          ) : (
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
              title="Intra-Tree Linked Spouse"
            >
              💍 In-Tree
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
          title={`${member.firstName} ${member.lastName}`}
        >
          {member.firstName} {member.lastName}
        </div>

        {/* Natal / Maiden Surname indicator for women */}
        {(isFemale || member.maidenSurname || member.maidenName) && (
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
            title={`माहेरचे नाव (Natal Surname): ${member.maidenSurname || member.lastName}`}
          >
            <span>माहेर:</span>
            <span>{member.maidenFatherName ? `${member.maidenFatherName} ` : ''}{member.maidenSurname || member.lastName}</span>
          </div>
        )}
      </div>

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
            transition: 'transform 0.15s ease',
          }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.15)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
        >
          <FiVolume2 />
        </button>
      </div>

      {/* View Natal Branch Button */}
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          onClick();
          const target = document.querySelector(`[data-member-id="${member.id}"]`);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
            target.classList.add('pulse-highlight');
            setTimeout(() => target.classList.remove('pulse-highlight'), 2000);
          }
        }}
        style={{
          width: '100%',
          padding: '0.32rem 0.45rem',
          fontSize: '0.68rem',
          borderRadius: '7px',
          fontWeight: 700,
          background: 'rgba(56, 189, 248, 0.16)',
          border: '1px solid rgba(56, 189, 248, 0.45)',
          color: '#38bdf8',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.3rem',
          marginBottom: '0.35rem',
          transition: 'all 0.2s ease',
        }}
        title={`View ${member.firstName}'s biological parent branch in the tree`}
      >
        <span>🌱 मूळ शाखा (Natal Branch)</span>
        <FiExternalLink style={{ fontSize: '0.72rem' }} />
      </button>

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

// ----------------------------------------------------------------------
// Requirement 2: Helper to find original parents available across ANY family tree
// ----------------------------------------------------------------------
export function getAvailableOriginalParents(
  member: FamilyMember,
  allFamilies: Family[] = []
): {
  father?: FamilyMember;
  mother?: FamilyMember;
  fatherFamily?: Family;
  motherFamily?: Family;
  hasAny: boolean;
} {
  if (!member.isAdopted) {
    return { hasAny: false };
  }
  const allMembers = allFamilies.length > 0 ? allFamilies.flatMap(f => f.members) : [];

  let father: FamilyMember | undefined;
  let mother: FamilyMember | undefined;

  if (member.originalFatherId) {
    father = allMembers.find(m => m.id === member.originalFatherId);
  }
  if (!father && member.originalFatherName) {
    const q = member.originalFatherName.trim().toLowerCase();
    father = allMembers.find(m => `${m.firstName} ${m.lastName}`.trim().toLowerCase() === q);
  }

  if (member.originalMotherId) {
    mother = allMembers.find(m => m.id === member.originalMotherId);
  }
  if (!mother && member.originalMotherName) {
    const q = member.originalMotherName.trim().toLowerCase();
    mother = allMembers.find(m => `${m.firstName} ${m.lastName}`.trim().toLowerCase() === q);
  }

  const fatherFamily = father ? allFamilies.find(f => f.members.some(m => m.id === father!.id)) : undefined;
  const motherFamily = mother ? allFamilies.find(f => f.members.some(m => m.id === mother!.id)) : undefined;

  return {
    father,
    mother,
    fatherFamily,
    motherFamily,
    hasAny: Boolean(father || mother),
  };
}

// ----------------------------------------------------------------------
// Requirement 2: Original Parents Tile Component for Adopted Child
// Displays the biological parents as a dedicated tile on the tree canvas
// ----------------------------------------------------------------------
function OriginalParentsTile({
  member,
  parentsInfo,
  selectedMemberId,
  onSelectMember,
  onSwitchFamily,
}: {
  member: FamilyMember;
  parentsInfo: {
    father?: FamilyMember;
    mother?: FamilyMember;
    fatherFamily?: Family;
    motherFamily?: Family;
    hasAny: boolean;
  };
  selectedMemberId: string | null;
  onSelectMember: (id: string) => void;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
}) {
  const { father, mother, fatherFamily, motherFamily } = parentsInfo;

  return (
    <div
      className="original-parents-card"
      style={{
        width: '215px',
        padding: '0.75rem 0.85rem',
        borderRadius: '16px',
        background: 'linear-gradient(145deg, rgba(6, 78, 59, 0.5) 0%, rgba(15, 23, 42, 0.94) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.45)',
        boxShadow: '0 8px 24px rgba(6, 78, 59, 0.35), inset 0 1px 1px rgba(16, 185, 129, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.45rem',
        position: 'relative',
        zIndex: 2,
      }}
    >
      {/* Header Pill */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          className="adopted-badge"
          style={{
            fontSize: '0.62rem',
            padding: '0.12rem 0.45rem',
            background: 'rgba(16, 185, 129, 0.25)',
            border: '1px solid rgba(16, 185, 129, 0.55)',
            color: '#6ee7b7',
          }}
          title={`Biological parents of ${member.firstName} (दत्तक विधान - मूळ आई-वडील)`}
        >
          🌿 मूळ जन्मदाते (Birth Parents)
        </span>
        <span style={{ fontSize: '0.6rem', color: '#a7f3d0', fontWeight: 600 }}>
          For {member.firstName}
        </span>
      </div>

      {/* Biological Father Sub-Tile (if available in tree) */}
      {father && (
        <div
          onClick={e => {
            e.stopPropagation();
            onSelectMember(father.id);
          }}
          style={{
            padding: '0.45rem 0.6rem',
            borderRadius: '10px',
            background: selectedMemberId === father.id
              ? 'rgba(56, 189, 248, 0.25)'
              : 'rgba(14, 165, 233, 0.12)',
            border: selectedMemberId === father.id
              ? '1.5px solid var(--accent-gold)'
              : '1px solid rgba(56, 189, 248, 0.35)',
            boxShadow: selectedMemberId === father.id
              ? '0 0 12px rgba(245, 158, 11, 0.4)'
              : 'none',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          title={`Click to view details of biological father: ${father.firstName} ${father.lastName}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.15rem' }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--male-primary)' }}>
              ♂ Biological Father (मूळ वडील)
            </span>
            {fatherFamily && (
              <span
                style={{
                  fontSize: '0.6rem',
                  padding: '0.05rem 0.35rem',
                  borderRadius: '6px',
                  background: 'rgba(56, 189, 248, 0.2)',
                  color: '#7dd3fc',
                  fontWeight: 600,
                }}
              >
                {fatherFamily.name}
              </span>
            )}
          </div>

          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {father.firstName} {father.lastName}
          </div>
          {father.marathiName && (
            <div style={{ fontSize: '0.72rem', color: '#fef08a', fontFamily: "'Noto Sans Devanagari', sans-serif" }}>
              {father.marathiName}
            </div>
          )}

          {fatherFamily && onSwitchFamily && (
            <div style={{ marginTop: '0.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onSwitchFamily(fatherFamily.id, father.id);
                }}
                className="btn btn-secondary"
                style={{
                  padding: '0.15rem 0.4rem',
                  fontSize: '0.62rem',
                  borderRadius: '6px',
                  gap: '0.2rem',
                  color: '#38bdf8',
                  borderColor: 'rgba(56, 189, 248, 0.3)',
                }}
                title={`Switch tree to ${fatherFamily.name}`}
              >
                <FiExternalLink style={{ fontSize: '0.65rem' }} /> {fatherFamily.name} Tree →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Biological Mother Sub-Tile (if available in tree) */}
      {mother && (
        <div
          onClick={e => {
            e.stopPropagation();
            onSelectMember(mother.id);
          }}
          style={{
            padding: '0.45rem 0.6rem',
            borderRadius: '10px',
            background: selectedMemberId === mother.id
              ? 'rgba(251, 113, 133, 0.25)'
              : 'rgba(244, 63, 94, 0.12)',
            border: selectedMemberId === mother.id
              ? '1.5px solid var(--accent-gold)'
              : '1px solid rgba(251, 113, 133, 0.35)',
            boxShadow: selectedMemberId === mother.id
              ? '0 0 12px rgba(245, 158, 11, 0.4)'
              : 'none',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
          title={`Click to view details of biological mother: ${mother.firstName} ${mother.lastName}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.15rem' }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--female-primary)' }}>
              ♀ Biological Mother (मूळ आई)
            </span>
            {motherFamily && (
              <span
                style={{
                  fontSize: '0.6rem',
                  padding: '0.05rem 0.35rem',
                  borderRadius: '6px',
                  background: 'rgba(251, 113, 133, 0.2)',
                  color: '#fbcfe8',
                  fontWeight: 600,
                }}
              >
                {motherFamily.name}
              </span>
            )}
          </div>

          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {mother.firstName} {mother.lastName}
          </div>
          {mother.marathiName && (
            <div style={{ fontSize: '0.72rem', color: '#fef08a', fontFamily: "'Noto Sans Devanagari', sans-serif" }}>
              {mother.marathiName}
            </div>
          )}

          {motherFamily && onSwitchFamily && (
            <div style={{ marginTop: '0.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onSwitchFamily(motherFamily.id, mother.id);
                }}
                className="btn btn-secondary"
                style={{
                  padding: '0.15rem 0.4rem',
                  fontSize: '0.62rem',
                  borderRadius: '6px',
                  gap: '0.2rem',
                  color: '#fb7185',
                  borderColor: 'rgba(251, 113, 133, 0.3)',
                }}
                title={`Switch tree to ${motherFamily.name}`}
              >
                <FiExternalLink style={{ fontSize: '0.65rem' }} /> {motherFamily.name} Tree →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// Biological Connector Component between Adopted Member & Original Parents Tile
// ----------------------------------------------------------------------
function BiologicalConnector({ member }: { member: FamilyMember }) {
  return (
    <div className="biological-connector">
      <div className="biological-badge-circle" title={`Biological parent connection for ${member.firstName} (मूळ जन्मदाते नाते)`}>
        🌱
      </div>
      <span style={{ fontSize: '0.6rem', color: '#34d399', marginTop: '2px', fontWeight: 700 }}>
        मूळ
      </span>
      <span
        style={{
          fontSize: '0.52rem',
          color: '#a7f3d0',
          background: 'rgba(16, 185, 129, 0.25)',
          border: '1px solid rgba(16, 185, 129, 0.45)',
          padding: '1px 4px',
          borderRadius: '5px',
          whiteSpace: 'nowrap',
          marginTop: '2px',
          fontWeight: 700,
        }}
      >
        Birth Roots
      </span>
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
  const { primary, spouses, intraSpouses, children, generation } = node;
  const hasChildren = children && children.length > 0;
  const isRoot = generation === 1;
  const hasAnySpouses = spouses.length > 0 || Boolean(intraSpouses && intraSpouses.length > 0);
  const allPool = useMemo(() => {
    return allFamilies.length > 0 ? allFamilies.flatMap(f => f.members) : [primary];
  }, [allFamilies, primary]);

  const primaryOriginalParents = useMemo(() => {
    return getAvailableOriginalParents(primary, allFamilies);
  }, [primary, allFamilies]);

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
            : hasAnySpouses
            ? 'rgba(0, 0, 0, 0.4)'
            : 'transparent',
          padding: isRoot
            ? '0.85rem 1.25rem'
            : hasAnySpouses
            ? '0.65rem 0.95rem'
            : '0',
          borderRadius: '22px',
          border: isRoot
            ? '1px solid rgba(245, 158, 11, 0.35)'
            : hasAnySpouses
            ? '1px solid rgba(255, 255, 255, 0.12)'
            : 'none',
          boxShadow: isRoot
            ? '0 10px 30px rgba(245, 158, 11, 0.12)'
            : hasAnySpouses
            ? '0 8px 24px rgba(0,0,0,0.3)'
            : 'none',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Requirement 2: Original Parents Tile for Adopted Child */}
        {primaryOriginalParents.hasAny && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem' }}>
            <OriginalParentsTile
              member={primary}
              parentsInfo={primaryOriginalParents}
              selectedMemberId={selectedMemberId}
              onSelectMember={onSelectMember}
              onSwitchFamily={onSwitchFamily}
            />
            <BiologicalConnector member={primary} />
          </div>
        )}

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
        {spouses.map(spouse => {
          const spouseOriginalParents = getAvailableOriginalParents(spouse, allFamilies);

          return (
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
                {/* Requirement 1: Cross-Cousin Marriage Indicator */}
                {isCrossCousinMarriage(primary, spouse, allPool) && (
                  <span
                    style={{
                      fontSize: '0.54rem',
                      color: '#f472b6',
                      background: 'rgba(244, 63, 94, 0.25)',
                      border: '1px solid rgba(244, 63, 94, 0.45)',
                      padding: '1px 4px',
                      borderRadius: '5px',
                      whiteSpace: 'nowrap',
                      marginTop: '2px',
                      fontWeight: 700,
                    }}
                    title={`Cross-Cousin Marriage (${getCrossCousinMarathiLabel(spouse)})`}
                  >
                    {getCrossCousinMarathiLabel(spouse)}
                  </span>
                )}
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

              {/* If spouse is adopted with original parents available in any family tree */}
              {spouseOriginalParents.hasAny && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem' }}>
                  <BiologicalConnector member={spouse} />
                  <OriginalParentsTile
                    member={spouse}
                    parentsInfo={spouseOriginalParents}
                    selectedMemberId={selectedMemberId}
                    onSelectMember={onSelectMember}
                    onSwitchFamily={onSwitchFamily}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* Intra-tree Spouses (Symmetric, richly styled LinkedSpouseCard) */}
        {intraSpouses && intraSpouses.map(isp => {
          const isCrossCousin = isCrossCousinMarriage(primary, isp, allPool);
          const cousinLabel = getCrossCousinMarathiLabel(isp);

          return (
            <React.Fragment key={isp.id}>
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
                  title="Married Couple (Intra-Tree Union)"
                >
                  <FiHeart />
                </div>
                <span style={{ fontSize: '0.64rem', color: '#fb7185', marginTop: '2px', fontWeight: 700 }}>
                  ⚭
                </span>
                {/* Cross-Cousin Marriage Indicator */}
                {isCrossCousin && (
                  <span
                    style={{
                      fontSize: '0.54rem',
                      color: '#f472b6',
                      background: 'rgba(244, 63, 94, 0.25)',
                      border: '1px solid rgba(244, 63, 94, 0.45)',
                      padding: '1px 4px',
                      borderRadius: '5px',
                      whiteSpace: 'nowrap',
                      marginTop: '2px',
                      fontWeight: 700,
                    }}
                    title={`Cross-Cousin Marriage (${cousinLabel})`}
                  >
                    {cousinLabel}
                  </span>
                )}
                {(primary.marriageDate || isp.marriageDate) && (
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
                    title={`Married: ${primary.marriageDate || isp.marriageDate}${primary.marriagePlace ? ` at ${primary.marriagePlace}` : ''}`}
                  >
                    {new Date(primary.marriageDate || isp.marriageDate!).getFullYear()}
                  </span>
                )}
              </div>

              {/* Linked Spouse Member Card */}
              <LinkedSpouseCard
                member={isp}
                partner={primary}
                allFamilies={allFamilies}
                currentFamilyId={currentFamilyId}
                onSwitchFamily={onSwitchFamily}
                isSelected={selectedMemberId === isp.id}
                isHighlighted={isMemberHighlighted(isp)}
                genderFilter={genderFilter}
                onClick={() => onSelectMember(isp.id)}
              />
            </React.Fragment>
          );
        })}
      </div>

      {/* Children Section: Vertical stem down + Horizontal branch bar + Child columns */}
      {hasChildren && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          {/* Vertical Stem dropping down from center of couple */}
          <div
            style={{
              width: '2px',
              height: '28px',
              background: 'rgba(56, 189, 248, 0.85)',
              boxShadow: '0 0 8px rgba(56, 189, 248, 0.4)',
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
                        background: 'rgba(56, 189, 248, 0.85)',
                        boxShadow: '0 0 6px rgba(56, 189, 248, 0.4)',
                        marginBottom: '0.4rem',
                      }}
                    />
                  ) : (
                    // Multiple children: 100% continuous horizontal bar with NO gap + drop line
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        alignSelf: 'stretch',
                        height: '26px',
                        marginBottom: '0.4rem',
                      }}
                    >
                      {/* Horizontal bar segment - spans full width of column so adjacent segments touch with ZERO gap */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: idx === 0 ? '50%' : '-4px',
                          right: idx === numChildren - 1 ? '50%' : '-4px',
                          height: '2px',
                          background: 'rgba(56, 189, 248, 0.85)',
                          boxShadow: '0 0 8px rgba(56, 189, 248, 0.45)',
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
                          background: 'rgba(56, 189, 248, 0.85)',
                          boxShadow: '0 0 6px rgba(56, 189, 248, 0.4)',
                        }}
                      />
                    </div>
                  )}

                  {/* Sibling content wrapper with horizontal spacing */}
                  <div style={{ padding: '0 1.25rem' }}>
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

  // Requirement 2: Context-aware kinship in the active family
  const kinship = useMemo(() => {
    return getKinshipInFamily(member, currentFamilyId, allFamilies);
  }, [member, currentFamilyId, allFamilies]);

  // Requirement 5: If in-law is from another family, then redirect family appears on ONLY that person!
  const isCrossFamilyInLaw = Boolean(member.familyId && currentFamilyId && member.familyId !== currentFamilyId);
  const nativeFamily = useMemo(() => {
    if (!isCrossFamilyInLaw || !allFamilies || allFamilies.length === 0) return null;
    return allFamilies.find(f => f.id === member.familyId) || null;
  }, [isCrossFamilyInLaw, member.familyId, allFamilies]);

  // Requirement 7: Check if two sisters are married to two brothers of same family
  const allPool = useMemo(() => {
    return allFamilies.length > 0 ? allFamilies.flatMap(f => f.members) : [member];
  }, [allFamilies, member]);
  const brothersSistersInfo = useMemo(() => {
    return checkBrothersMarriedToSisters(member, allPool);
  }, [member, allPool]);

  const isDimmed = genderFilter !== 'all' && member.gender !== genderFilter;

  const cardClass = isMale
    ? 'member-card-male'
    : isFemale
    ? 'member-card-female'
    : 'member-card-other';

  return (
    <div
      data-member-id={member.id}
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

          {/* Requirement 2: KINSHIP / BLOOD STATUS BADGE (Context-aware: Blood in native, In-law in cross) */}
          {kinship === 'founder' ? (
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
          ) : kinship === 'adopted' ? (
            <span className="adopted-badge" style={{ padding: '0.12rem 0.4rem', fontSize: '0.62rem' }} title="Adopted into the family">
              🌿 Adopted
            </span>
          ) : kinship === 'blood' ? (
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
          ) : kinship === 'in-law' || kinship === 'spouse' ? (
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
                  ? `In-law family member by marriage (${getSpouseIds(member).length} partners)`
                  : 'In-law family member by marriage (Spouse / Partner)'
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
              title="Not considered family member by blood without parents or spouse in tree"
            >
              ⚠️ Unlinked
            </span>
          )}

          {/* Requirement 7: Cultural Co-Sister (जावा) / Co-Brother (साडू) Badge */}
          {brothersSistersInfo.isMatch && (
            <span
              style={{
                fontSize: '0.6rem',
                fontWeight: 700,
                padding: '0.1rem 0.35rem',
                borderRadius: '6px',
                background: isMale ? 'rgba(56, 189, 248, 0.25)' : 'rgba(236, 72, 153, 0.25)',
                color: isMale ? '#7dd3fc' : '#f472b6',
                border: `1px solid ${isMale ? 'rgba(56, 189, 248, 0.45)' : 'rgba(236, 72, 153, 0.45)'}`,
              }}
              title={brothersSistersInfo.details}
            >
              {isMale ? '👬 साडू' : '👭 जावा'}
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

      {/* English Full Name with Natal Surname (Requirement 6) */}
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
          title={`${member.firstName} ${member.lastName}`}
        >
          {member.firstName} {member.lastName}
        </div>

        {/* Natal / Maiden Surname indicator for women */}
        {(isFemale || member.maidenSurname || member.maidenName) && (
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
            title={`माहेरचे नाव (Natal Surname): ${member.maidenSurname || member.lastName}`}
          >
            <span>माहेर:</span>
            <span>{member.maidenFatherName ? `${member.maidenFatherName} ` : ''}{member.maidenSurname || member.lastName}</span>
          </div>
        )}
      </div>

      {/* Requirement 5: Cross-Family Redirect Button ONLY on the in-law from another family! */}
      {isCrossFamilyInLaw && nativeFamily && (
        <div style={{ marginBottom: '0.45rem' }}>
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              if (onSwitchFamily) {
                onSwitchFamily(nativeFamily.id, member.id);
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
            title={`Go to native family: ${nativeFamily.name}`}
          >
            <FiExternalLink style={{ fontSize: '0.75rem', flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              🌿 {nativeFamily.name.replace(/^The\s+/, '').split(' ')[0]} Tree →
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
