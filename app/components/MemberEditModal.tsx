'use client';
import { useState, useEffect } from 'react';
import { FamilyMember, Family, Gender, getSpouseIds } from '@/lib/types';
import { FiX, FiSave, FiTrash2, FiUser, FiHeart, FiCalendar, FiLink, FiHome } from 'react-icons/fi';

interface MemberEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: FamilyMember | null; // null if adding new
  family: Family;
  allFamilies?: Family[];
  onSave: (memberData: Partial<FamilyMember>) => Promise<void>;
  onDelete?: (memberId: string) => Promise<void>;
}

export default function MemberEditModal({
  isOpen,
  onClose,
  member,
  family,
  allFamilies = [],
  onSave,
  onDelete,
}: MemberEditModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [marathiName, setMarathiName] = useState('');
  const [maidenName, setMaidenName] = useState('');
  const [maidenSurname, setMaidenSurname] = useState('');
  const [maidenFatherName, setMaidenFatherName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [generation, setGeneration] = useState<number>(1);
  const [birthDate, setBirthDate] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [isLiving, setIsLiving] = useState(true);
  const [birthPlace, setBirthPlace] = useState('');
  const [marriageDate, setMarriageDate] = useState('');
  const [marriagePlace, setMarriagePlace] = useState('');
  const [deathPlace, setDeathPlace] = useState('');
  const [spouseId, setSpouseId] = useState('');
  const [spouseIds, setSpouseIds] = useState<string[]>([]);
  const [newSpouseToAdd, setNewSpouseToAdd] = useState('');
  const [fatherId, setFatherId] = useState('');
  const [motherId, setMotherId] = useState('');
  const [occupation, setOccupation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [isAdopted, setIsAdopted] = useState(false);
  const [originalFatherId, setOriginalFatherId] = useState('');
  const [originalMotherId, setOriginalMotherId] = useState('');
  const [originalFatherName, setOriginalFatherName] = useState('');
  const [originalMotherName, setOriginalMotherName] = useState('');
  const [adoptionDate, setAdoptionDate] = useState('');
  const [adoptionPlace, setAdoptionPlace] = useState('');
  const [originalFatherMode, setOriginalFatherMode] = useState<'select' | 'custom'>('select');
  const [originalMotherMode, setOriginalMotherMode] = useState<'select' | 'custom'>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (member) {
      setFirstName(member.firstName || '');
      setLastName(member.lastName || '');
      setMarathiName(member.marathiName || '');
      setMaidenSurname(member.maidenSurname || member.maidenName || '');
      setMaidenName(member.maidenSurname || member.maidenName || '');
      setMaidenFatherName(member.maidenFatherName || '');
      setGender(member.gender || 'male');
      setGeneration(member.generation || 1);
      setIsAdopted(Boolean(member.isAdopted));
      setOriginalFatherId(member.originalFatherId || '');
      setOriginalMotherId(member.originalMotherId || '');
      setOriginalFatherName(member.originalFatherName || '');
      setOriginalMotherName(member.originalMotherName || '');
      setAdoptionDate(member.adoptionDate || '');
      setAdoptionPlace(member.adoptionPlace || '');
      setOriginalFatherMode(member.originalFatherName && !member.originalFatherId ? 'custom' : 'select');
      setOriginalMotherMode(member.originalMotherName && !member.originalMotherId ? 'custom' : 'select');
      setBirthDate(member.birthDate || '');
      setDeathDate(member.deathDate || '');
      setIsLiving(member.isLiving ?? !member.deathDate);
      setBirthPlace(member.birthPlace || '');
      setMarriageDate(member.marriageDate || '');
      setMarriagePlace(member.marriagePlace || '');
      setDeathPlace(member.deathPlace || '');
      const sids = getSpouseIds(member);
      setSpouseIds(sids);
      setSpouseId(sids[0] || '');
      setNewSpouseToAdd('');
      setFatherId(member.fatherId || '');
      setMotherId(member.motherId || '');
      setOccupation(member.occupation || '');
      setPhone(member.phone || '');
      setEmail(member.email || '');
      setBio(member.bio || '');
    } else {
      setFirstName('');
      setLastName(family.name.replace(/^The\s+/, '').split(' ')[0] || '');
      setMarathiName('');
      setMaidenSurname('');
      setMaidenName('');
      setMaidenFatherName('');
      setGender('male');
      setGeneration(1);
      setIsAdopted(false);
      setOriginalFatherId('');
      setOriginalMotherId('');
      setOriginalFatherName('');
      setOriginalMotherName('');
      setAdoptionDate('');
      setAdoptionPlace('');
      setOriginalFatherMode('select');
      setOriginalMotherMode('select');
      setBirthDate('');
      setDeathDate('');
      setIsLiving(true);
      setBirthPlace(family.origin || '');
      setMarriageDate('');
      setMarriagePlace('');
      setDeathPlace('');
      setSpouseId('');
      setSpouseIds([]);
      setNewSpouseToAdd('');
      setFatherId('');
      setMotherId('');
      setOccupation('');
      setPhone('');
      setEmail('');
      setBio('');
    }
    setError('');
  }, [member, family, isOpen]);

  if (!isOpen) return null;

  // Find linked spouse information (can be from this family or another family)
  const effectiveFamilies = allFamilies.length > 0 ? allFamilies : [family];
  const allMembers = effectiveFamilies.flatMap(f => f.members);
  const selectedSpouse = spouseId ? allMembers.find(m => m.id === spouseId) : null;
  const selectedSpouseFamily = selectedSpouse
    ? effectiveFamilies.find(f => f.members.some(m => m.id === selectedSpouse.id))
    : null;
  const isSpouseFromAnotherFamily = Boolean(
    selectedSpouseFamily && selectedSpouseFamily.id !== family.id
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!firstName.trim()) throw new Error('First name is required');

      // Validation for female members:
      // If female, and has marriage info/spouse, but spouse is NOT linked from another family:
      // Surname before marriage (maidenSurname) is required!
      const isMarried = Boolean(marriageDate || marriagePlace || spouseIds.length > 0);
      if (gender === 'female' && isMarried && !isSpouseFromAnotherFamily) {
        if (!maidenSurname.trim() && !maidenName.trim()) {
          throw new Error('Surname Before Marriage (माहेरचे आडनाव) is required for female members when not linked to another family.');
        }
      }

      const effectiveMaiden = maidenSurname.trim() || maidenName.trim() || undefined;
      const primarySpouse = spouseIds[0] || undefined;

      await onSave({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        marathiName: marathiName.trim() || undefined,
        maidenName: effectiveMaiden,
        maidenSurname: effectiveMaiden,
        maidenFatherName: maidenFatherName.trim() || undefined,
        gender,
        generation: Number(generation),
        birthDate: birthDate || undefined,
        deathDate: isLiving ? undefined : deathDate || undefined,
        deathPlace: isLiving ? undefined : deathPlace || undefined,
        isLiving,
        isAdopted: Boolean(isAdopted),
        originalFatherId: isAdopted ? (originalFatherMode === 'select' ? originalFatherId || undefined : undefined) : undefined,
        originalMotherId: isAdopted ? (originalMotherMode === 'select' ? originalMotherId || undefined : undefined) : undefined,
        originalFatherName: isAdopted ? (originalFatherMode === 'custom' ? originalFatherName.trim() || undefined : undefined) : undefined,
        originalMotherName: isAdopted ? (originalMotherMode === 'custom' ? originalMotherName.trim() || undefined : undefined) : undefined,
        adoptionDate: isAdopted ? adoptionDate || undefined : undefined,
        adoptionPlace: isAdopted ? adoptionPlace.trim() || undefined : undefined,
        birthPlace: birthPlace.trim() || undefined,
        marriageDate: marriageDate || undefined,
        marriagePlace: marriagePlace.trim() || undefined,
        spouseId: primarySpouse,
        spouseIds: spouseIds,
        fatherId: fatherId || undefined,
        motherId: motherId || undefined,
        occupation: occupation.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        bio: bio.trim() || undefined,
      });

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save member');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!member || !onDelete) return;
    if (confirm(`Are you sure you want to delete ${member.firstName} ${member.lastName}?`)) {
      setLoading(true);
      try {
        await onDelete(member.id);
        onClose();
      } catch (err: any) {
        setError(err.message || 'Failed to delete');
      } finally {
        setLoading(false);
      }
    }
  };

  const currentFamilyOtherMembers = family.members.filter(m => !member || m.id !== member.id);
  const otherFamilies = effectiveFamilies.filter(f => f.id !== family.id);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(10px)',
        zIndex: 110,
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
          maxWidth: '680px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '2rem',
          background: '#0d1523',
          border: '1px solid rgba(255, 255, 255, 0.15)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.4rem' }}>
              {member ? 'Edit Family Member' : 'Add New Family Member'}
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              In &quot;{family.name}&quot;
            </p>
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
              borderRadius: '8px',
              background: 'rgba(244, 63, 94, 0.15)',
              color: '#fb7185',
              fontSize: '0.85rem',
              marginBottom: '1rem',
              border: '1px solid rgba(244, 63, 94, 0.3)',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          {/* First & Last Name */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                First Name *
              </label>
              <input
                type="text"
                required
                className="form-input"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                placeholder="e.g. Rajesh"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                {gender === 'female' ? 'Surname / Natal Surname (माहेरचे आडनाव)' : 'Last Name (Surname)'}
              </label>
              <input
                type="text"
                className="form-input"
                value={lastName}
                onChange={e => {
                  setLastName(e.target.value);
                  if (gender === 'female' && !maidenSurname) {
                    setMaidenSurname(e.target.value);
                    setMaidenName(e.target.value);
                  }
                }}
                placeholder={gender === 'female' ? "Natal family surname (e.g. Sharma)" : "e.g. Kapoor"}
              />
              {gender === 'female' && (
                <span style={{ fontSize: '0.74rem', color: '#f472b6', marginTop: '0.2rem', display: 'block' }}>
                  ℹ️ Girls retain their natal/original surname from the family they are born into.
                </span>
              )}
            </div>
          </div>

          {/* Marathi Name (Devanagari) */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: '#fef08a', marginBottom: '0.4rem', fontWeight: 600 }}>
              मराठीत नाव (Name in Marathi / Devanagari)
            </label>
            <input
              type="text"
              className="form-input"
              value={marathiName}
              onChange={e => setMarathiName(e.target.value)}
              placeholder="उदा. डॉ. राजेश कपूर / सौ. मीनाक्षी कुलकर्णी"
              style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}
            />
          </div>

          {/* Gender, Generation & Adoption */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Gender (Color Grading) *
              </label>
              <select
                className="form-input"
                value={gender}
                onChange={e => setGender(e.target.value as Gender)}
              >
                <option value="male">♂ Male (Sapphire Blue)</option>
                <option value="female">♀ Female (Ruby Rose)</option>
                <option value="other">Other / Non-Binary</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Generation (Tier in Tree) *
              </label>
              <select
                className="form-input"
                value={generation}
                onChange={e => setGeneration(Number(e.target.value))}
              >
                <option value={1}>Generation 1 (Patriarchs / Elders / पहिली पिढी)</option>
                <option value={2}>Generation 2 (Children / Partners / दुसरी पिढी)</option>
                <option value={3}>Generation 3 (Grandchildren / तिसरी पिढी)</option>
                <option value={4}>Generation 4 (Great-Grandchildren / चौथी पिढी)</option>
                <option value={5}>Generation 5 (Great-Great-Grandchildren / पाचवी पिढी)</option>
                <option value={6}>Generation 6 (Sixth Generation Heirs / सहावी पिढी)</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: isAdopted ? '#34d399' : 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: isAdopted ? 600 : 400 }}>
                Kinship / Lineage Type
              </label>
              <select
                className="form-input"
                value={isAdopted ? 'adopted' : 'blood'}
                onChange={e => setIsAdopted(e.target.value === 'adopted')}
                style={{
                  borderColor: isAdopted ? '#10b981' : undefined,
                  color: isAdopted ? '#6ee7b7' : undefined,
                }}
              >
                <option value="blood">
                  {spouseIds.length > 0 && !fatherId && !motherId
                    ? '💍 In-Law / Partner (By Marriage)'
                    : Number(generation) === 1
                    ? '👑 Founding Elder (Gen 1)'
                    : fatherId || motherId
                    ? '🧬 Family Member by Blood'
                    : '📋 Blood Lineage (Unlinked until parents/spouse set)'}
                </option>
                <option value="adopted">🌿 Adopted Member (दत्तक विधान)</option>
              </select>
            </div>
          </div>

          {/* Lineage Link Notice for Generation > 1 */}
          {Number(generation) > 1 && !fatherId && !motherId && spouseIds.length === 0 && !isAdopted && (
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '12px',
                background: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#7dd3fc',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                lineHeight: 1.4,
              }}
            >
              <span style={{ fontSize: '1.1rem' }}>ℹ️</span>
              <span>
                <strong>Unlinked Member:</strong> This member can be saved to the database. They will <strong>not be considered a family member by blood</strong> in the tree until you update their <strong>Father</strong> or <strong>Mother</strong> (linked by parentage) or <strong>Spouse</strong> (linked by marriage/partner).
              </span>
            </div>
          )}

          {/* Maiden / Natal Family Background (Especially for Girls / Women) */}
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(236, 72, 153, 0.07)',
              border: '1px solid rgba(236, 72, 153, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: '#f472b6',
                fontWeight: 700,
                fontSize: '0.88rem',
                marginBottom: '0.4rem',
              }}
            >
              <FiHome /> Maiden / Natal Family Background (माहेरची माहिती)
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
              Surname before marriage is required for female members when their natal family is not linked as another tree.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-primary)', marginBottom: '0.35rem', fontWeight: 600 }}>
                  Surname Before Marriage (माहेरचे आडनाव) {gender === 'female' && !isSpouseFromAnotherFamily && '*'}
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={maidenSurname}
                  onChange={e => {
                    setMaidenSurname(e.target.value);
                    setMaidenName(e.target.value);
                  }}
                  placeholder="उदा. जोशी / Deshmukh"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  Father&apos;s Name Before Marriage (माहेरचे वडिलांचे नाव)
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={maidenFatherName}
                  onChange={e => setMaidenFatherName(e.target.value)}
                  placeholder="उदा. विठ्ठलराव / Vitthalrao (Optional)"
                />
              </div>
            </div>
          </div>

          {/* Birth Date & Birth Place (Google Maps searchable) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Birth Date
              </label>
              <input
                type="date"
                className="form-input"
                value={birthDate}
                onChange={e => setBirthDate(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Birth Place (Google Maps Searchable)
              </label>
              <input
                type="text"
                className="form-input"
                value={birthPlace}
                onChange={e => setBirthPlace(e.target.value)}
                placeholder="e.g. Pune, Maharashtra"
              />
            </div>
          </div>

          {/* Marriage Date & Marriage Place */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#fb7185', marginBottom: '0.4rem' }}>
                Marriage / Wedding Date
              </label>
              <input
                type="date"
                className="form-input"
                value={marriageDate}
                onChange={e => setMarriageDate(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#fb7185', marginBottom: '0.4rem' }}>
                Marriage Place (Google Maps Searchable)
              </label>
              <input
                type="text"
                className="form-input"
                value={marriagePlace}
                onChange={e => setMarriagePlace(e.target.value)}
                placeholder="e.g. Jaipur, Rajasthan"
              />
            </div>
          </div>

          {/* Spouse / Partner Selector (Supports Multiple Spouses & Cross-Family Linking) */}
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(244, 63, 94, 0.05)',
              border: '1px solid rgba(244, 63, 94, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ fontSize: '0.88rem', color: '#fb7185', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FiHeart /> Spouses / Partners ({spouseIds.length})
              </label>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                Supports multiple spouses & children per union
              </span>
            </div>

            {/* List of currently linked spouses */}
            {spouseIds.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {spouseIds.map((sid, idx) => {
                  const spMember = allMembers.find(m => m.id === sid);
                  const spFam = effectiveFamilies.find(f => f.members.some(m => m.id === sid));
                  const isCross = Boolean(spFam && spFam.id !== family.id);

                  if (!spMember) return null;

                  return (
                    <div
                      key={sid}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.6rem 0.85rem',
                        borderRadius: '10px',
                        background: 'rgba(0, 0, 0, 0.35)',
                        border: '1px solid rgba(244, 63, 94, 0.3)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.45rem',
                            borderRadius: '6px',
                            background: 'rgba(244, 63, 94, 0.25)',
                            color: '#fb7185',
                          }}
                        >
                          Partner {idx + 1}
                        </span>
                        <div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#fef08a' }}>
                            {spMember.firstName} {spMember.lastName} {spMember.marathiName ? `(${spMember.marathiName})` : ''}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                            Gen {spMember.generation} • {isCross ? `Tree: ${spFam?.name}` : 'Current Family'}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const updated = spouseIds.filter(id => id !== sid);
                          setSpouseIds(updated);
                          setSpouseId(updated[0] || '');
                        }}
                        className="btn btn-secondary"
                        style={{
                          padding: '0.25rem 0.55rem',
                          fontSize: '0.75rem',
                          color: '#fb7185',
                          borderColor: 'rgba(244, 63, 94, 0.4)',
                        }}
                        title="Unlink this spouse"
                      >
                        <FiX /> Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '0.3rem 0' }}>
                No spouses currently linked. Select below to add a partner.
              </div>
            )}

            {/* Add another spouse picker */}
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginTop: '0.25rem' }}>
              <select
                className="form-input"
                style={{ flex: 1 }}
                value={newSpouseToAdd}
                onChange={e => setNewSpouseToAdd(e.target.value)}
              >
                <option value="">+ Select a member to add as spouse...</option>

                {/* Current Family members not already in spouseIds */}
                <optgroup label={`Current Family (${family.name})`}>
                  {currentFamilyOtherMembers
                    .filter(m => !spouseIds.includes(m.id))
                    .map(m => (
                      <option key={m.id} value={m.id}>
                        {m.firstName} {m.lastName} {m.marathiName ? `(${m.marathiName})` : ''} - Gen {m.generation}
                      </option>
                    ))}
                </optgroup>

                {/* Other Families */}
                {otherFamilies.map(f => (
                  <optgroup key={f.id} label={`Family: ${f.name}`}>
                    {f.members
                      .filter(m => !spouseIds.includes(m.id))
                      .map(m => (
                        <option key={m.id} value={m.id}>
                          {m.firstName} {m.lastName} {m.marathiName ? `(${m.marathiName})` : ''} [Gen {m.generation}]
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>

              <button
                type="button"
                disabled={!newSpouseToAdd}
                onClick={() => {
                  if (newSpouseToAdd && !spouseIds.includes(newSpouseToAdd)) {
                    const updated = [...spouseIds, newSpouseToAdd];
                    setSpouseIds(updated);
                    setSpouseId(updated[0] || '');
                    setNewSpouseToAdd('');
                  }
                }}
                className="btn btn-rose"
                style={{ whiteSpace: 'nowrap', padding: '0.55rem 0.95rem', fontSize: '0.82rem' }}
              >
                + Add Partner
              </button>
            </div>
          </div>

          {/* Living Status, Death Date & Death Place */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Living Status
              </label>
              <select
                className="form-input"
                value={isLiving ? 'living' : 'deceased'}
                onChange={e => setIsLiving(e.target.value === 'living')}
              >
                <option value="living">Living</option>
                <option value="deceased">Deceased</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Death Date (if deceased)
              </label>
              <input
                type="date"
                className="form-input"
                value={deathDate}
                disabled={isLiving}
                onChange={e => setDeathDate(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Deceased Place (Google Maps)
              </label>
              <input
                type="text"
                className="form-input"
                value={deathPlace}
                disabled={isLiving}
                onChange={e => setDeathPlace(e.target.value)}
                placeholder="e.g. Mumbai, India"
              />
            </div>
          </div>

          {/* Parents (Father & Mother) with Partner Guidance */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: isAdopted ? '#34d399' : 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: isAdopted ? 600 : 400 }}>
                {isAdopted ? '🌿 Adoptive Father (दत्तक वडील)' : 'Father'}
              </label>
              <select
                className="form-input"
                value={fatherId}
                onChange={e => setFatherId(e.target.value)}
              >
                <option value="">None / Unknown</option>
                <optgroup label={`${family.name} (Current Family)`}>
                  {currentFamilyOtherMembers
                    .filter(m => m.gender === 'male' || !m.gender)
                    .map(m => {
                      const isSpouseOfMother = motherId && getSpouseIds(allMembers.find(mm => mm.id === motherId)).includes(m.id);
                      return (
                        <option key={m.id} value={m.id}>
                          {isSpouseOfMother ? '💖 [Spouse of Mother] ' : ''}{m.firstName} {m.lastName} (Gen {m.generation})
                        </option>
                      );
                    })}
                </optgroup>
                {otherFamilies.map(of => {
                  const maleMembers = of.members.filter(m => (!member || m.id !== member.id) && (m.gender === 'male' || !m.gender));
                  if (maleMembers.length === 0) return null;
                  return (
                    <optgroup key={of.id} label={`${of.name} (Cross-Family)`}>
                      {maleMembers.map(m => {
                        const isSpouseOfMother = motherId && getSpouseIds(allMembers.find(mm => mm.id === motherId)).includes(m.id);
                        return (
                          <option key={m.id} value={m.id}>
                            {isSpouseOfMother ? '💖 [Spouse of Mother] ' : ''}{m.firstName} {m.lastName} (Gen {m.generation})
                          </option>
                        );
                      })}
                    </optgroup>
                  );
                })}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: isAdopted ? '#34d399' : 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: isAdopted ? 600 : 400 }}>
                {isAdopted ? '🌿 Adoptive Mother (दत्तक आई)' : 'Mother'}
              </label>
              <select
                className="form-input"
                value={motherId}
                onChange={e => setMotherId(e.target.value)}
              >
                <option value="">None / Unknown</option>
                <optgroup label={`${family.name} (Current Family)`}>
                  {currentFamilyOtherMembers
                    .filter(m => m.gender === 'female' || !m.gender)
                    .map(m => {
                      const isSpouseOfFather = fatherId && getSpouseIds(allMembers.find(mm => mm.id === fatherId)).includes(m.id);
                      return (
                        <option key={m.id} value={m.id}>
                          {isSpouseOfFather ? '💖 [Spouse of Father] ' : ''}{m.firstName} {m.lastName} (Gen {m.generation})
                        </option>
                      );
                    })}
                </optgroup>
                {otherFamilies.map(of => {
                  const femaleMembers = of.members.filter(m => (!member || m.id !== member.id) && (m.gender === 'female' || !m.gender));
                  if (femaleMembers.length === 0) return null;
                  return (
                    <optgroup key={of.id} label={`${of.name} (Cross-Family)`}>
                      {femaleMembers.map(m => {
                        const isSpouseOfFather = fatherId && getSpouseIds(allMembers.find(mm => mm.id === fatherId)).includes(m.id);
                        return (
                          <option key={m.id} value={m.id}>
                            {isSpouseOfFather ? '💖 [Spouse of Father] ' : ''}{m.firstName} {m.lastName} (Gen {m.generation})
                          </option>
                        );
                      })}
                    </optgroup>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Adoption Details & Biological Lineage (दत्तक विधान व मूळ आई-वडील) */}
          {isAdopted && (
            <div
              style={{
                padding: '1.1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(16, 185, 129, 0.07)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#34d399', fontWeight: 700, fontSize: '0.92rem' }}>
                  <span>🌿</span> Adoption & Biological Lineage (दत्तक विधान व मूळ आई-वडील)
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '0.15rem 0.55rem',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.2)',
                    color: '#6ee7b7',
                    fontWeight: 600,
                  }}
                >
                  Adopted Member
                </span>
              </div>

              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                Assign original (biological) parents by picking an existing member from any family tree, or enter their names directly. You can also specify adoption date and place.
              </p>

              {/* Biological Father */}
              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.25)',
                  padding: '0.85rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.82rem', color: '#6ee7b7', fontWeight: 600 }}>
                    Biological / Original Father (मूळ जन्मदाते वडील)
                  </label>
                  <div style={{ display: 'flex', gap: '0.35rem', fontSize: '0.75rem' }}>
                    <button
                      type="button"
                      onClick={() => setOriginalFatherMode('select')}
                      className="btn"
                      style={{
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.72rem',
                        background: originalFatherMode === 'select' ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
                        border: '1px solid',
                        borderColor: originalFatherMode === 'select' ? '#10b981' : 'rgba(255,255,255,0.15)',
                        color: originalFatherMode === 'select' ? '#6ee7b7' : 'var(--text-secondary)',
                      }}
                    >
                      From Family Tree
                    </button>
                    <button
                      type="button"
                      onClick={() => setOriginalFatherMode('custom')}
                      className="btn"
                      style={{
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.72rem',
                        background: originalFatherMode === 'custom' ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
                        border: '1px solid',
                        borderColor: originalFatherMode === 'custom' ? '#10b981' : 'rgba(255,255,255,0.15)',
                        color: originalFatherMode === 'custom' ? '#6ee7b7' : 'var(--text-secondary)',
                      }}
                    >
                      Custom Name
                    </button>
                  </div>
                </div>

                {originalFatherMode === 'select' ? (
                  <select
                    className="form-input"
                    value={originalFatherId}
                    onChange={e => setOriginalFatherId(e.target.value)}
                  >
                    <option value="">None / Unknown</option>
                    <optgroup label={`Current Family (${family.name})`}>
                      {currentFamilyOtherMembers
                        .filter(m => m.gender === 'male' || !m.gender)
                        .map(m => (
                          <option key={m.id} value={m.id}>
                            {m.firstName} {m.lastName} {m.marathiName ? `(${m.marathiName})` : ''} - Gen {m.generation}
                          </option>
                        ))}
                    </optgroup>
                    {otherFamilies.map(f => (
                      <optgroup key={f.id} label={`Family: ${f.name}`}>
                        {f.members
                          .filter(m => m.gender === 'male' || !m.gender)
                          .map(m => (
                            <option key={m.id} value={m.id}>
                              {m.firstName} {m.lastName} {m.marathiName ? `(${m.marathiName})` : ''} [Gen {m.generation}]
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="form-input"
                    value={originalFatherName}
                    onChange={e => setOriginalFatherName(e.target.value)}
                    placeholder="उदा. श्रीकांत अनंत जोशी / Shrikant Joshi"
                  />
                )}
              </div>

              {/* Biological Mother */}
              <div
                style={{
                  background: 'rgba(0, 0, 0, 0.25)',
                  padding: '0.85rem',
                  borderRadius: '8px',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.82rem', color: '#6ee7b7', fontWeight: 600 }}>
                    Biological / Original Mother (मूळ जन्मदाती आई)
                  </label>
                  <div style={{ display: 'flex', gap: '0.35rem', fontSize: '0.75rem' }}>
                    <button
                      type="button"
                      onClick={() => setOriginalMotherMode('select')}
                      className="btn"
                      style={{
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.72rem',
                        background: originalMotherMode === 'select' ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
                        border: '1px solid',
                        borderColor: originalMotherMode === 'select' ? '#10b981' : 'rgba(255,255,255,0.15)',
                        color: originalMotherMode === 'select' ? '#6ee7b7' : 'var(--text-secondary)',
                      }}
                    >
                      From Family Tree
                    </button>
                    <button
                      type="button"
                      onClick={() => setOriginalMotherMode('custom')}
                      className="btn"
                      style={{
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.72rem',
                        background: originalMotherMode === 'custom' ? 'rgba(16, 185, 129, 0.25)' : 'transparent',
                        border: '1px solid',
                        borderColor: originalMotherMode === 'custom' ? '#10b981' : 'rgba(255,255,255,0.15)',
                        color: originalMotherMode === 'custom' ? '#6ee7b7' : 'var(--text-secondary)',
                      }}
                    >
                      Custom Name
                    </button>
                  </div>
                </div>

                {originalMotherMode === 'select' ? (
                  <select
                    className="form-input"
                    value={originalMotherId}
                    onChange={e => setOriginalMotherId(e.target.value)}
                  >
                    <option value="">None / Unknown</option>
                    <optgroup label={`Current Family (${family.name})`}>
                      {currentFamilyOtherMembers
                        .filter(m => m.gender === 'female' || !m.gender)
                        .map(m => (
                          <option key={m.id} value={m.id}>
                            {m.firstName} {m.lastName} {m.marathiName ? `(${m.marathiName})` : ''} - Gen {m.generation}
                          </option>
                        ))}
                    </optgroup>
                    {otherFamilies.map(f => (
                      <optgroup key={f.id} label={`Family: ${f.name}`}>
                        {f.members
                          .filter(m => m.gender === 'female' || !m.gender)
                          .map(m => (
                            <option key={m.id} value={m.id}>
                              {m.firstName} {m.lastName} {m.marathiName ? `(${m.marathiName})` : ''} [Gen {m.generation}]
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="form-input"
                    value={originalMotherName}
                    onChange={e => setOriginalMotherName(e.target.value)}
                    placeholder="उदा. राधिका श्रीकांत जोशी / Radhika Joshi"
                  />
                )}
              </div>

              {/* Adoption Date & Adoption Place */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#6ee7b7', marginBottom: '0.35rem' }}>
                    Adoption Date (दत्तक विधान तारीख)
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={adoptionDate}
                    onChange={e => setAdoptionDate(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: '#6ee7b7', marginBottom: '0.35rem' }}>
                    Adoption Place (Google Maps Searchable)
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={adoptionPlace}
                    onChange={e => setAdoptionPlace(e.target.value)}
                    placeholder="उदा. पुणे, महाराष्ट्र / Pune, Maharashtra"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Occupation */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Occupation / Profession
            </label>
            <input
              type="text"
              className="form-input"
              value={occupation}
              onChange={e => setOccupation(e.target.value)}
              placeholder="e.g. Software Engineer, Surgeon, Teacher"
            />
          </div>

          {/* Contact Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Phone Number
              </label>
              <input
                type="text"
                className="form-input"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Email Address
              </label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
          </div>

          {/* Biography */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Biography / Notes
            </label>
            <textarea
              className="form-input"
              rows={3}
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Memories, life story, passions, family contributions..."
            />
          </div>

          {/* Action Buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            {member && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                className="btn btn-secondary"
                style={{ color: '#fb7185', borderColor: 'rgba(244, 63, 94, 0.4)' }}
                disabled={loading}
              >
                <FiTrash2 /> Delete Member
              </button>
            ) : (
              <div />
            )}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" onClick={onClose} className="btn btn-secondary" disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="btn btn-rose" disabled={loading}>
                <FiSave /> {loading ? 'Saving...' : member ? 'Save Changes' : 'Create Member'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
