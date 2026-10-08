'use client';
import {
  FamilyMember,
  Family,
  AuthUser,
  getSpouseIds,
  getKinshipInFamily,
  isCrossCousinMarriage,
  checkBrothersMarriedToSisters,
} from '@/lib/types';
import {
  FiX,
  FiUser,
  FiHeart,
  FiCalendar,
  FiMapPin,
  FiBriefcase,
  FiBookOpen,
  FiPhone,
  FiMail,
  FiEdit,
  FiCompass,
  FiVolume2,
  FiExternalLink,
  FiLink,
} from 'react-icons/fi';
import { speakMarathi } from '@/lib/speech';

interface MemberDetailViewProps {
  member: FamilyMember | null;
  family: Family;
  allFamilies?: Family[];
  onClose: () => void;
  onSelectMember: (memberId: string) => void;
  onSwitchFamily?: (familyId: string, memberId?: string) => void;
  currentUser?: AuthUser | null;
  onEditMember?: (member: FamilyMember) => void;
}

export default function MemberDetailView({
  member,
  family,
  allFamilies = [],
  onClose,
  onSelectMember,
  onSwitchFamily,
  currentUser,
  onEditMember,
}: MemberDetailViewProps) {
  if (!member) return null;

  // Pool all members across loaded families for cross-family kinship and descendant tracking
  const allMembersPool = allFamilies.length > 0 ? allFamilies.flatMap(f => f.members) : family.members;

  // Resolve all spouses: first in current family, then across all families
  const spouseIds = getSpouseIds(member);
  const resolvedSpouses: { spouse: FamilyMember; spouseFamily: Family; isCrossFamily: boolean }[] = [];
  spouseIds.forEach(sId => {
    let sp = family.members.find(m => m.id === sId);
    let spFam = family;
    if (!sp && allFamilies.length > 0) {
      for (const f of allFamilies) {
        const found = f.members.find(m => m.id === sId);
        if (found) {
          sp = found;
          spFam = f;
          break;
        }
      }
    }
    if (sp) {
      resolvedSpouses.push({
        spouse: sp,
        spouseFamily: spFam,
        isCrossFamily: spFam.id !== family.id,
      });
    }
  });

  const spouse = resolvedSpouses[0]?.spouse;
  const spouseFamily = resolvedSpouses[0]?.spouseFamily || family;
  const isCrossFamilySpouse = Boolean(spouse && spouseFamily.id !== family.id);

  // Requirement 5: Member is cross-family in-law if member's familyId is different from current family
  const isMemberCrossFamilyInLaw = Boolean(member.familyId && member.familyId !== family.id);
  const memberNativeFamily = isMemberCrossFamilyInLaw
    ? allFamilies.find(f => f.id === member.familyId) || family
    : null;

  // Requirement 2: Context-aware kinship in the active family
  const currentKinship = getKinshipInFamily(member, family.id, allFamilies);

  // Requirement 1: Cross-cousin marriage check (मामाची मुलगी / मामाचा मुलगा)
  const crossCousinSpouses = resolvedSpouses.filter(({ spouse: sp }) =>
    isCrossCousinMarriage(member, sp, allMembersPool)
  );

  // Requirement 7: Two sisters married to two brothers check (साडू / जावा)
  const brothersSistersMatch = checkBrothersMarriedToSisters(member, allMembersPool);

  // Requirement 3: Immediate kin resolution across all families pool so children & grandchildren
  // of married daughters / sons are visible in both families
  const father = allMembersPool.find(m => m.id === member.fatherId);
  const mother = allMembersPool.find(m => m.id === member.motherId);
  const children = allMembersPool.filter(m => m.fatherId === member.id || m.motherId === member.id);
  const childIds = new Set(children.map(c => c.id));
  const grandChildren = allMembersPool.filter(
    m => (m.fatherId && childIds.has(m.fatherId)) || (m.motherId && childIds.has(m.motherId))
  );
  const siblings = allMembersPool.filter(
    m =>
      m.id !== member.id &&
      ((member.fatherId && m.fatherId === member.fatherId) ||
        (member.motherId && m.motherId === member.motherId))
  );

  // Resolve biological/original parents if adopted
  let originalFather: FamilyMember | undefined;
  let originalFatherFamily: Family = family;
  if (member.originalFatherId) {
    originalFather = allMembersPool.find(m => m.id === member.originalFatherId);
    if (originalFather) {
      originalFatherFamily = allFamilies.find(f => f.members.some(m => m.id === originalFather!.id)) || family;
    }
  }
  const isCrossFamilyOriginalFather = Boolean(originalFather && originalFatherFamily.id !== family.id);

  let originalMother: FamilyMember | undefined;
  let originalMotherFamily: Family = family;
  if (member.originalMotherId) {
    originalMother = allMembersPool.find(m => m.id === member.originalMotherId);
    if (originalMother) {
      originalMotherFamily = allFamilies.find(f => f.members.some(m => m.id === originalMother!.id)) || family;
    }
  }
  const isCrossFamilyOriginalMother = Boolean(originalMother && originalMotherFamily.id !== family.id);

  const isMale = member.gender === 'male';
  const isFemale = member.gender === 'female';

  const content = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Header with Close and Edit */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            className={
              isMale ? 'gender-badge-male' : isFemale ? 'gender-badge-female' : 'gender-badge-other'
            }
            style={{
              padding: '0.3rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            {isMale ? '♂ Male' : isFemale ? '♀ Female' : 'Other'}
          </span>
          <span
            style={{
              background: 'rgba(255,255,255,0.06)',
              padding: '0.3rem 0.65rem',
              borderRadius: '12px',
              fontSize: '0.75rem',
              color: 'var(--text-secondary)',
            }}
          >
            Gen {member.generation}
          </span>
          {currentKinship === 'founder' ? (
            <span
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 600,
                background: 'rgba(245, 158, 11, 0.15)',
                color: '#fef08a',
                border: '1px solid rgba(245, 158, 11, 0.35)',
              }}
            >
              👑 Founding Patriarch / Matriarch
            </span>
          ) : currentKinship === 'adopted' ? (
            <span className="adopted-badge" style={{ padding: '0.25rem 0.6rem' }}>
              🌿 Adopted Member
            </span>
          ) : currentKinship === 'blood' ? (
            <span
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 600,
                background: 'rgba(56, 189, 248, 0.15)',
                color: '#7dd3fc',
                border: '1px solid rgba(56, 189, 248, 0.35)',
              }}
            >
              🧬 Family Member by Blood Lineage
            </span>
          ) : currentKinship === 'in-law' || currentKinship === 'spouse' ? (
            <span
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 600,
                background: 'rgba(244, 63, 94, 0.15)',
                color: '#fbcfe8',
                border: '1px solid rgba(244, 63, 94, 0.35)',
              }}
            >
              💍 {spouseIds.length > 1 ? `In-Law / Partner (${spouseIds.length} Spouses)` : 'In-Law / Partner (By Marriage)'}
            </span>
          ) : (
            <span
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 600,
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#fca5a5',
                border: '1px solid rgba(239, 68, 68, 0.35)',
              }}
            >
              ⚠️ Unlinked (Not Blood Relative)
            </span>
          )}

          {/* Requirement 7: Cultural Co-Sister (जावा) / Co-Brother (साडू) Badge */}
          {brothersSistersMatch.isMatch && (
            <span
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: 700,
                background: isMale ? 'rgba(56, 189, 248, 0.2)' : 'rgba(236, 72, 153, 0.2)',
                color: isMale ? '#7dd3fc' : '#f472b6',
                border: `1px solid ${isMale ? 'rgba(56, 189, 248, 0.45)' : 'rgba(236, 72, 153, 0.45)'}`,
              }}
              title={brothersSistersMatch.details}
            >
              {isMale ? '👬 साडू / Co-Brothers' : '👭 जावा / Co-Sisters'}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {currentUser && onEditMember && (
            <button
              onClick={() => onEditMember(member)}
              className="btn btn-secondary"
              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', gap: '0.35rem' }}
              title="Edit this family member"
            >
              <FiEdit /> Edit
            </button>
          )}
          <button
            onClick={onClose}
            className="btn btn-secondary"
            style={{
              padding: '0.4rem',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
            }}
            title="Close details"
          >
            <FiX style={{ fontSize: '1.2rem' }} />
          </button>
        </div>
      </div>

      {/* Main Profile Info Header (No Avatar - Pure Typography) */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.02)',
          padding: '1.1rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.6rem', marginBottom: '0.2rem', lineHeight: 1.2, fontWeight: 800 }}>
              {member.firstName} {member.lastName}
            </h2>
            {member.maidenName && (
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '0.35rem' }}>
                (née {member.maidenName})
              </div>
            )}
            <div
              style={{
                fontSize: '0.85rem',
                color: member.isLiving ? '#34d399' : 'var(--text-muted)',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: member.isLiving ? '#10b981' : '#64748b',
                }}
              />
              {member.isLiving ? 'Living' : 'Deceased'}
              {member.birthDate && (
                <span style={{ color: 'var(--text-secondary)' }}>
                  • b. {new Date(member.birthDate).getFullYear()}
                  {member.deathDate ? ` - d. ${new Date(member.deathDate).getFullYear()}` : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Marathi Name Banner & Audio Voice Pronunciation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '0.85rem',
            padding: '0.65rem 0.95rem',
            borderRadius: '12px',
            background: 'rgba(245, 158, 11, 0.09)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            boxShadow: '0 4px 15px rgba(245, 158, 11, 0.08)',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.7rem',
                color: 'var(--text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                fontWeight: 600,
              }}
            >
              मराठीत नाव (Marathi Name)
            </div>
            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#fef08a',
                letterSpacing: '0.02em',
                marginTop: '1px',
                fontFamily: "'Noto Sans Devanagari', 'Mukta', sans-serif",
              }}
            >
              {member.marathiName || `${member.firstName} ${member.lastName}`}
            </div>
          </div>

          <button
            type="button"
            onClick={() => speakMarathi(member.marathiName || `${member.firstName} ${member.lastName}`)}
            className="btn btn-gold"
            style={{
              padding: '0.45rem 0.85rem',
              fontSize: '0.85rem',
              gap: '0.45rem',
              borderRadius: '20px',
              fontWeight: 700,
              boxShadow: '0 2px 10px rgba(245, 158, 11, 0.3)',
            }}
            title="मराठीत नाव ऐका (Hear Marathi Voice Pronunciation)"
          >
            <FiVolume2 style={{ fontSize: '1.1rem' }} />
            <span>ऐका (Listen)</span>
          </button>
        </div>
      </div>

      {/* Requirement 5: Cross-Family In-Law Navigation Banner (ONLY when THIS member is an in-law from another family) */}
      {isMemberCrossFamilyInLaw && memberNativeFamily && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.16) 0%, rgba(14, 165, 233, 0.08) 100%)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
            boxShadow: '0 4px 20px rgba(56, 189, 248, 0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <FiLink /> Inter-Family Union (In-Law Member)
            </span>
            <span style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem', borderRadius: '10px', background: 'rgba(56, 189, 248, 0.25)', color: '#bae6fd', fontWeight: 600 }}>
              Original Blood Lineage
            </span>
          </div>

          <div style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
            This member belongs to the <strong>{memberNativeFamily.name}</strong> family tree (currently viewed from <strong>{family.name}</strong>).
          </div>

          <button
            type="button"
            onClick={() => {
              if (onSwitchFamily) onSwitchFamily(memberNativeFamily.id, member.id);
            }}
            className="btn btn-rose"
            style={{
              padding: '0.65rem 1.15rem',
              fontSize: '0.9rem',
              gap: '0.5rem',
              justifyContent: 'center',
              fontWeight: 700,
              boxShadow: '0 4px 15px rgba(244, 63, 94, 0.35)',
            }}
          >
            <FiExternalLink /> Go to {memberNativeFamily.name} Tree →
          </button>
        </div>
      )}

      {/* Requirement 1: Cross-Cousin Marriage Info Card */}
      {crossCousinSpouses.length > 0 && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.12) 0%, rgba(244, 63, 94, 0.06) 100%)',
            border: '1px solid rgba(236, 72, 153, 0.35)',
            borderRadius: 'var(--radius-md)',
            padding: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f472b6', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <FiHeart /> Cross-Cousin Marriage (मामे-भाचे नाते: मामाची मुलगी / आत्याचा मुलगा)
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
            Marriage between brother-sister's children (मामाची मुलगी किंवा आत्याचा मुलगा). Married to <strong>{crossCousinSpouses.map(s => `${s.spouse.firstName} ${s.spouse.lastName}`).join(', ')}</strong>.
          </div>
        </div>
      )}

      {/* Requirement 7: Two sisters married to two brothers */}
      {brothersSistersMatch.isMatch && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.12) 0%, rgba(139, 92, 246, 0.06) 100%)',
            border: '1px solid rgba(168, 85, 247, 0.35)',
            borderRadius: 'var(--radius-md)',
            padding: '0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span>🤝</span> {brothersSistersMatch.details}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
            Two sisters are married to two brothers of the same family. Corresponding partner pair: <strong>{brothersSistersMatch.partnerPairName}</strong>.
          </div>
        </div>
      )}

      {/* Else: Family Surname and Father Name (if available) when not linked to another tree */}
      {!isCrossFamilySpouse && (member.maidenSurname || member.maidenName || member.maidenFatherName || (isFemale && (member.marriageDate || member.marriagePlace || spouse))) && (
        <div
          style={{
            background: 'rgba(236, 72, 153, 0.08)',
            padding: '0.95rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(236, 72, 153, 0.28)',
          }}
        >
          <div
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#f472b6',
              marginBottom: '0.55rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span>🏠</span> Family Background (माहेरची / मूळ घराण्याची माहिती)
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                Family Surname (माहेरचे आडनाव)
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fbcfe8' }}>
                {member.maidenSurname || member.maidenName || (
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontStyle: 'italic', fontSize: '0.82rem' }}>
                    Not recorded
                  </span>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                Father&apos;s Name (वडिलांचे नाव)
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                {member.maidenFatherName || (
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontStyle: 'italic', fontSize: '0.82rem' }}>
                    Not recorded
                  </span>
                )}
              </div>
            </div>
          </div>

          {(member.maidenSurname || member.maidenName) && (
            <div
              style={{
                marginTop: '0.65rem',
                paddingTop: '0.5rem',
                borderTop: '1px dashed rgba(236, 72, 153, 0.22)',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
              }}
            >
              {member.maidenFatherName ? (
                <>वडिलांचे नाव व आडनाव: <strong style={{ color: '#fbcfe8' }}>{member.maidenFatherName} {member.maidenSurname || member.maidenName}</strong></>
              ) : (
                <>कुटुंबाचे आडनाव: <strong style={{ color: '#fbcfe8' }}>{member.maidenSurname || member.maidenName}</strong></>
              )}
            </div>
          )}
        </div>
      )}

      {/* Birth & Origin Details with Google Maps Link */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '0.75rem',
          background: 'rgba(0, 0, 0, 0.25)',
          padding: '0.9rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Birth Date</div>
          <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            {member.birthDate || 'Unknown'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Birth Place</div>
          <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            {member.birthPlace ? (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(member.birthPlace)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: 'var(--accent-gold)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
                title="View Birth Place on Google Maps"
              >
                <FiMapPin style={{ flexShrink: 0 }} />
                <span>{member.birthPlace}</span>
                <FiExternalLink style={{ fontSize: '0.72rem', opacity: 0.75 }} />
              </a>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>Not listed</span>
            )}
          </div>
        </div>
        {member.occupation && (
          <div style={{ gridColumn: 'span 2' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Profession</div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <FiBriefcase style={{ color: isMale ? 'var(--male-primary)' : 'var(--female-primary)' }} />
              {member.occupation}
            </div>
          </div>
        )}
      </div>

      {/* Marriage Details Section with Google Maps Link */}
      {(member.marriageDate || member.marriagePlace || spouse) && (
        <div
          style={{
            background: 'rgba(244, 63, 94, 0.05)',
            padding: '0.9rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(244, 63, 94, 0.25)',
          }}
        >
          <div
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#fb7185',
              marginBottom: '0.55rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <FiHeart /> Marriage & Matrimony
            </span>
            {isCrossFamilySpouse && (
              <span
                style={{
                  fontSize: '0.68rem',
                  padding: '0.15rem 0.5rem',
                  borderRadius: '12px',
                  background: 'rgba(56, 189, 248, 0.15)',
                  color: '#38bdf8',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  textTransform: 'none',
                }}
              >
                Cross-Family Union
              </span>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Marriage Date</div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {member.marriageDate || (spouse?.marriageDate ? spouse.marriageDate : 'Not specified')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Marriage Place</div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                {member.marriagePlace || spouse?.marriagePlace ? (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(member.marriagePlace || spouse?.marriagePlace || '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#fb7185',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    }}
                    title="View Marriage Location on Google Maps"
                  >
                    <FiMapPin style={{ flexShrink: 0 }} />
                    <span>{member.marriagePlace || spouse?.marriagePlace}</span>
                    <FiExternalLink style={{ fontSize: '0.72rem', opacity: 0.75 }} />
                  </a>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>Not listed</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Deceased Details Section with Google Maps Link (if deceased) */}
      {(!member.isLiving || member.deathDate || member.deathPlace) && (
        <div
          style={{
            background: 'rgba(100, 116, 139, 0.08)',
            padding: '0.9rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(100, 116, 139, 0.25)',
          }}
        >
          <div
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-muted)',
              marginBottom: '0.55rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <span>🕊️</span> In Loving Memory (Deceased Information)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Date of Passing</div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {member.deathDate || 'Unknown'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>Resting / Deceased Place</div>
              <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                {member.deathPlace ? (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(member.deathPlace)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    }}
                    title="View Resting Place on Google Maps"
                  >
                    <FiMapPin style={{ flexShrink: 0 }} />
                    <span>{member.deathPlace}</span>
                    <FiExternalLink style={{ fontSize: '0.72rem', opacity: 0.75 }} />
                  </a>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>Not listed</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Biography */}
      {member.bio && (
        <div>
          <div
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--accent-gold)',
              marginBottom: '0.4rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <FiBookOpen /> Biography & Legacy
          </div>
          <p
            style={{
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              background: 'rgba(255, 255, 255, 0.02)',
              padding: '0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-color)',
            }}
          >
            {member.bio}
          </p>
        </div>
      )}

      {/* Immediate Family Links */}
      <div>
        <div
          style={{
            fontSize: '0.82rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--accent-gold)',
            marginBottom: '0.6rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <FiCompass /> Immediate Kinship
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {/* Spouses / Partners */}
          {resolvedSpouses.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {resolvedSpouses.map(({ spouse: sp, spouseFamily: spFam, isCrossFamily }) => (
                <div
                  key={sp.id}
                  onClick={() => {
                    onSelectMember(sp.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    background: isCrossFamily ? 'rgba(56, 189, 248, 0.08)' : 'rgba(244, 63, 94, 0.08)',
                    border: isCrossFamily ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(244, 63, 94, 0.25)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <FiHeart style={{ color: isCrossFamily ? '#38bdf8' : '#fb7185' }} />
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span>Spouse / Partner</span>
                        {isCrossFamily && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              padding: '0.1rem 0.45rem',
                              borderRadius: '10px',
                              background: 'rgba(56, 189, 248, 0.2)',
                              color: '#7dd3fc',
                              fontWeight: 700,
                            }}
                          >
                            From {spFam.name}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                        {sp.firstName} {sp.lastName} {sp.marathiName ? `(${sp.marathiName})` : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    {isCrossFamily && onSwitchFamily && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onSwitchFamily(spFam.id, sp.id);
                        }}
                        className="btn btn-secondary"
                        style={{
                          padding: '0.2rem 0.5rem',
                          fontSize: '0.7rem',
                          borderRadius: '6px',
                          color: '#38bdf8',
                          borderColor: 'rgba(56, 189, 248, 0.4)',
                        }}
                        title={`Go to ${spFam.name} Tree`}
                      >
                        <FiExternalLink /> Tree →
                      </button>
                    )}
                    <span style={{ fontSize: '0.75rem', color: isCrossFamily ? '#38bdf8' : '#fb7185' }}>
                      View Details →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: '0.6rem 0.85rem',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
              }}
            >
              No spouse linked in family tree
            </div>
          )}

          {/* Parents */}
          {(father || mother) && (
            <div style={{ display: 'grid', gridTemplateColumns: father && mother ? '1fr 1fr' : '1fr', gap: '0.5rem' }}>
              {father && (
                <div
                  onClick={() => onSelectMember(father.id)}
                  style={{
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    background: 'rgba(14, 165, 233, 0.08)',
                    border: '1px solid rgba(14, 165, 233, 0.25)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    {member.isAdopted ? '🌿 Adoptive Father (दत्तक वडील)' : 'Father'}
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--male-primary)' }}>
                    {father.firstName} {father.lastName}
                  </div>
                </div>
              )}
              {mother && (
                <div
                  onClick={() => onSelectMember(mother.id)}
                  style={{
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    background: 'rgba(244, 63, 94, 0.08)',
                    border: '1px solid rgba(244, 63, 94, 0.25)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    {member.isAdopted ? '🌿 Adoptive Mother (दत्तक आई)' : 'Mother'}
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--female-primary)' }}>
                    {mother.firstName} {mother.lastName}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Adoption & Biological Lineage Card (दत्तक विधान व मूळ आई-वडील) */}
          {member.isAdopted && (
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(5, 150, 105, 0.06) 100%)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                borderRadius: 'var(--radius-md)',
                padding: '0.95rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                boxShadow: '0 4px 20px rgba(16, 185, 129, 0.12)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#34d399',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <span>🌿</span> Biological Lineage (मूळ जन्मदाते व दत्तक विधान)
                </span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.25)',
                    color: '#a7f3d0',
                    fontWeight: 600,
                  }}
                >
                  दत्तक पुत्र / कन्या
                </span>
              </div>

              {/* Biological Parents Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.65rem' }}>
                {/* Biological Father */}
                <div
                  style={{
                    background: 'rgba(0, 0, 0, 0.25)',
                    padding: '0.7rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', color: '#6ee7b7', marginBottom: '0.2rem', fontWeight: 600 }}>
                    Biological Father (मूळ वडील)
                  </div>
                  {originalFather ? (
                    <div
                      onClick={() => {
                        onSelectMember(originalFather.id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--male-primary)' }}>
                        {originalFather.firstName} {originalFather.lastName} {originalFather.marathiName ? `(${originalFather.marathiName})` : ''}
                      </div>
                      {isCrossFamilyOriginalFather && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: '#38bdf8' }}>
                            From {originalFatherFamily.name}
                          </span>
                          {onSwitchFamily && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onSwitchFamily(originalFatherFamily.id, originalFather.id);
                              }}
                              className="btn btn-secondary"
                              style={{
                                padding: '0.12rem 0.4rem',
                                fontSize: '0.65rem',
                                borderRadius: '6px',
                                color: '#38bdf8',
                                borderColor: 'rgba(56, 189, 248, 0.4)',
                              }}
                            >
                              <FiExternalLink /> Tree →
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : member.originalFatherName ? (
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f1f5f9' }}>
                      {member.originalFatherName}
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', fontStyle: 'italic' }}>
                      Not recorded
                    </span>
                  )}
                </div>

                {/* Biological Mother */}
                <div
                  style={{
                    background: 'rgba(0, 0, 0, 0.25)',
                    padding: '0.7rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', color: '#6ee7b7', marginBottom: '0.2rem', fontWeight: 600 }}>
                    Biological Mother (मूळ आई)
                  </div>
                  {originalMother ? (
                    <div
                      onClick={() => {
                        onSelectMember(originalMother.id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--female-primary)' }}>
                        {originalMother.firstName} {originalMother.lastName} {originalMother.marathiName ? `(${originalMother.marathiName})` : ''}
                      </div>
                      {isCrossFamilyOriginalMother && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                          <span style={{ fontSize: '0.7rem', color: '#fb7185' }}>
                            From {originalMotherFamily.name}
                          </span>
                          {onSwitchFamily && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onSwitchFamily(originalMotherFamily.id, originalMother.id);
                              }}
                              className="btn btn-secondary"
                              style={{
                                padding: '0.12rem 0.4rem',
                                fontSize: '0.65rem',
                                borderRadius: '6px',
                                color: '#fb7185',
                                borderColor: 'rgba(251, 113, 133, 0.4)',
                              }}
                            >
                              <FiExternalLink /> Tree →
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : member.originalMotherName ? (
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#f1f5f9' }}>
                      {member.originalMotherName}
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', fontStyle: 'italic' }}>
                      Not recorded
                    </span>
                  )}
                </div>
              </div>

              {/* Adoption Date & Place */}
              {(member.adoptionDate || member.adoptionPlace) && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '0.65rem',
                    paddingTop: '0.45rem',
                    borderTop: '1px dashed rgba(16, 185, 129, 0.25)',
                  }}
                >
                  {member.adoptionDate && (
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '0.15rem' }}>
                        Adoption Date (दत्तक तारीख)
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <FiCalendar style={{ color: '#34d399' }} />
                        {member.adoptionDate}
                      </div>
                    </div>
                  )}
                  {member.adoptionPlace && (
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '0.15rem' }}>
                        Adoption Place (दत्तक ठिकाण)
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(member.adoptionPlace)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: '#6ee7b7',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            textDecoration: 'underline',
                            textUnderlineOffset: '3px',
                          }}
                          title="View Adoption Place on Google Maps"
                        >
                          <FiMapPin style={{ flexShrink: 0 }} />
                          <span>{member.adoptionPlace}</span>
                          <FiExternalLink style={{ fontSize: '0.7rem', opacity: 0.75 }} />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Children (Partitioned by spouse if multiple spouses) */}
          {children.length > 0 && (
            <div style={{ marginTop: '0.3rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {resolvedSpouses.length > 1 ? (
                <>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    Children ({children.length} total across {resolvedSpouses.length} spouses)
                  </div>
                  {resolvedSpouses.map(({ spouse: sp }) => {
                    const spChildren = children.filter(
                      c => c.fatherId === sp.id || c.motherId === sp.id
                    );
                    if (spChildren.length === 0) return null;
                    return (
                      <div
                        key={sp.id}
                        style={{
                          background: 'rgba(244, 63, 94, 0.06)',
                          padding: '0.55rem 0.75rem',
                          borderRadius: '10px',
                          border: '1px solid rgba(244, 63, 94, 0.2)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.72rem',
                            color: '#fbcfe8',
                            fontWeight: 700,
                            marginBottom: '0.35rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}
                        >
                          <span>🌿</span> Children with {sp.firstName} ({spChildren.length})
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {spChildren.map(child => (
                            <button
                              key={child.id}
                              onClick={() => onSelectMember(child.id)}
                              className="btn btn-secondary"
                              style={{
                                padding: '0.35rem 0.7rem',
                                fontSize: '0.8rem',
                                borderRadius: '16px',
                                color: child.gender === 'male' ? 'var(--male-primary)' : 'var(--female-primary)',
                                borderColor:
                                  child.isAdopted
                                    ? '#34d399'
                                    : child.gender === 'male'
                                    ? 'rgba(56, 189, 248, 0.3)'
                                    : 'rgba(251, 113, 133, 0.3)',
                              }}
                            >
                              {child.isAdopted ? '🌿 ' : ''}
                              {child.firstName} {child.lastName}
                              {child.isAdopted ? ' (Adopted)' : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {/* Children without either of the known spouses as the other parent */}
                  {(() => {
                    const knownSpouseIds = new Set(resolvedSpouses.map(s => s.spouse.id));
                    const otherChildren = children.filter(
                      c => !knownSpouseIds.has(c.fatherId || '') && !knownSpouseIds.has(c.motherId || '')
                    );
                    if (otherChildren.length === 0) return null;
                    return (
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.03)',
                          padding: '0.55rem 0.75rem',
                          borderRadius: '10px',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: '0.35rem' }}>
                          Other Children of {member.firstName} ({otherChildren.length})
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {otherChildren.map(child => (
                            <button
                              key={child.id}
                              onClick={() => onSelectMember(child.id)}
                              className="btn btn-secondary"
                              style={{
                                padding: '0.35rem 0.7rem',
                                fontSize: '0.8rem',
                                borderRadius: '16px',
                                color: child.gender === 'male' ? 'var(--male-primary)' : 'var(--female-primary)',
                              }}
                            >
                              {child.isAdopted ? '🌿 ' : ''}
                              {child.firstName} {child.lastName}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : (
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    Children ({children.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {children.map(child => (
                      <button
                        key={child.id}
                        onClick={() => onSelectMember(child.id)}
                        className="btn btn-secondary"
                        style={{
                          padding: '0.35rem 0.7rem',
                          fontSize: '0.8rem',
                          borderRadius: '16px',
                          color: child.gender === 'male' ? 'var(--male-primary)' : 'var(--female-primary)',
                          borderColor:
                            child.isAdopted
                              ? '#34d399'
                              : child.gender === 'male'
                              ? 'rgba(56, 189, 248, 0.3)'
                              : 'rgba(251, 113, 133, 0.3)',
                        }}
                      >
                        {child.isAdopted ? '🌿 ' : ''}
                        {child.firstName} {child.lastName}
                        {child.isAdopted ? ' (Adopted)' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Requirement 3: Grandchildren (नातवंडे - visible in both maternal and paternal families) */}
          {grandChildren.length > 0 && (
            <div style={{ marginTop: '0.3rem' }}>
              <div style={{ fontSize: '0.75rem', color: '#c084fc', fontWeight: 600, marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <span>✨</span> Grandchildren (नातवंडे - {grandChildren.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {grandChildren.map(gc => (
                  <button
                    key={gc.id}
                    onClick={() => onSelectMember(gc.id)}
                    className="btn btn-secondary"
                    style={{
                      padding: '0.32rem 0.65rem',
                      fontSize: '0.78rem',
                      borderRadius: '16px',
                      color: gc.gender === 'male' ? 'var(--male-primary)' : 'var(--female-primary)',
                      borderColor: 'rgba(168, 85, 247, 0.3)',
                    }}
                  >
                    {gc.firstName} {gc.lastName} (Gen {gc.generation})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Siblings */}
          {siblings.length > 0 && (
            <div style={{ marginTop: '0.3rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                Siblings ({siblings.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {siblings.map(sib => (
                  <button
                    key={sib.id}
                    onClick={() => onSelectMember(sib.id)}
                    className="btn btn-secondary"
                    style={{
                      padding: '0.3rem 0.65rem',
                      fontSize: '0.78rem',
                      borderRadius: '16px',
                    }}
                  >
                    {sib.firstName} {sib.lastName}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contact Details (if available) */}
      {(member.phone || member.email) && (
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            padding: '0.85rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            fontSize: '0.84rem',
          }}
        >
          {member.phone && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <FiPhone style={{ color: 'var(--accent-gold)' }} />
              <a href={`tel:${member.phone}`} style={{ color: 'var(--text-primary)' }}>
                {member.phone}
              </a>
            </div>
          )}
          {member.email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <FiMail style={{ color: '#38bdf8' }} />
              <a href={`mailto:${member.email}`} style={{ color: 'var(--text-primary)' }}>
                {member.email}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* 1. Desktop / Laptop Sidebar (shown on screens >= 900px) */}
      <aside className="desktop-member-sidebar" style={{ padding: '1.75rem' }}>
        {content}
      </aside>

      {/* 2. Mobile Popup / Bottom Sheet Modal (shown on screens < 900px) */}
      <div className="mobile-member-modal-overlay" onClick={onClose}>
        <div
          className="mobile-member-modal-content"
          onClick={e => e.stopPropagation()}
        >
          <div className="mobile-drag-handle" />
          {content}
        </div>
      </div>
    </>
  );
}
