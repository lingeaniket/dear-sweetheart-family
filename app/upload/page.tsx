'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import {
  FiUploadCloud,
  FiFileText,
  FiDownload,
  FiCheckCircle,
  FiAlertTriangle,
  FiUsers,
  FiLayers,
  FiLock,
  FiArrowRight,
} from 'react-icons/fi';
import { Family, AuthUser } from '@/lib/types';

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [targetFamilyId, setTargetFamilyId] = useState<string>('');
  const [mode, setMode] = useState<'create_new' | 'replace' | 'append'>('create_new');
  const [customFamilyName, setCustomFamilyName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Load families and auth
    fetch('/api/families')
      .then(r => r.json())
      .then(data => {
        if (data.families) {
          setFamilies(data.families);
          if (data.families.length > 0) {
            setTargetFamilyId(data.families[0].id);
          }
        }
      })
      .catch(() => {});

    fetch('/api/auth/me')
      .then(r => r.json())
      .then(data => {
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        } else {
          setCurrentUser(null);
        }
      })
      .catch(() => setCurrentUser(null))
      .finally(() => setAuthChecking(false));
  }, []);

  const handleFileChange = async (selectedFile: File | null) => {
    if (!selectedFile) {
      setFile(null);
      setPreviewRows([]);
      return;
    }

    setFile(selectedFile);
    setMessage(null);

    // Auto set family name from file name if creating new
    const baseName = selectedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    setCustomFamilyName(baseName.charAt(0).toUpperCase() + baseName.slice(1) + ' Tree');

    try {
      const buffer = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      if (firstSheet) {
        const rows = XLSX.utils.sheet_to_json<any>(workbook.Sheets[firstSheet]);
        setPreviewRows(rows.slice(0, 15)); // First 15 for preview
      }
    } catch (err: any) {
      console.error('Failed to preview file:', err);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    if (!currentUser) {
      setMessage({
        type: 'error',
        text: 'You must be logged in as an Administrator to upload and modify family trees.',
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('familyId', targetFamilyId);
    formData.append('mode', mode);
    if (customFamilyName) {
      formData.append('customFamilyName', customFamilyName);
    }

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setMessage({
        type: 'success',
        text: data.message || `Successfully imported ${data.stats?.total || ''} members!`,
      });

      // Redirect to home after 1.5s
      setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Error uploading file' });
    } finally {
      setLoading(false);
    }
  };

  const downloadSampleTemplate = () => {
    window.location.href = '/api/template';
  };

  if (authChecking) {
    return (
      <div style={{ minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h3 style={{ color: 'var(--text-secondary)' }}>Verifying administrator credentials...</h3>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div style={{ maxWidth: '520px', margin: '5rem auto', padding: '1.5rem', textAlign: 'center' }}>
        <div className="glassmorphism" style={{ padding: '2.5rem 2rem' }}>
          <div
            style={{
              width: '68px',
              height: '68px',
              borderRadius: '50%',
              background: 'rgba(244, 63, 94, 0.15)',
              border: '1px solid rgba(244, 63, 94, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto',
              color: '#fb7185',
              fontSize: '1.8rem',
            }}
          >
            <FiLock />
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.6rem' }}>Admin Access Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.75rem', fontSize: '0.92rem', lineHeight: 1.6 }}>
            The XLSX file upload and family tree ingestion system is exclusively available to authenticated administrators. Please sign in to manage family tree data.
          </p>
          <button
            onClick={() => router.push('/login')}
            className="btn btn-rose"
            style={{ width: '100%', justifyContent: 'center', padding: '0.75rem', fontSize: '0.95rem', gap: '0.5rem' }}
          >
            Go to Admin Login <FiArrowRight />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem 5rem 1.5rem' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 1rem',
            borderRadius: '30px',
            background: 'rgba(56, 189, 248, 0.1)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            color: '#38bdf8',
            fontSize: '0.82rem',
            fontWeight: 600,
            marginBottom: '0.75rem',
          }}
        >
          <FiUploadCloud /> Excel Spreadsheet Importer
        </div>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
          Upload <span className="text-gradient-romance">Family Tree</span> Spreadsheet
        </h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '650px', margin: '0 auto', fontSize: '0.98rem' }}>
          Import an Excel (.xlsx, .xls) or CSV file with your family members, generations, genders, and kinship ties.
        </p>
      </div>

      {/* Main Grid: Upload & Instructions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '3rem' }}>
        {/* Left Form: File Drop & Configuration */}
        <div className="glassmorphism" style={{ padding: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FiFileText style={{ color: 'var(--accent-gold)' }} />
            Select Excel File
          </h2>

          <form onSubmit={handleUploadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            {/* Drag & Drop Zone */}
            <div
              onDragOver={e => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              style={{
                border: isDragging ? '2px dashed #38bdf8' : '2px dashed var(--border-color)',
                borderRadius: '16px',
                padding: '2.5rem 1.5rem',
                textAlign: 'center',
                background: isDragging ? 'rgba(56, 189, 248, 0.08)' : 'rgba(0, 0, 0, 0.25)',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onClick={() => document.getElementById('excel-file-input')?.click()}
            >
              <input
                id="excel-file-input"
                type="file"
                accept=".xlsx, .xls, .csv"
                style={{ display: 'none' }}
                onChange={e => handleFileChange(e.target.files?.[0] || null)}
              />
              <FiUploadCloud style={{ fontSize: '2.75rem', color: isDragging ? '#38bdf8' : 'var(--text-secondary)', marginBottom: '0.75rem' }} />
              <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '0.25rem' }}>
                {file ? file.name : 'Choose an Excel (.xlsx) file or drag here'}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Supports standard .xlsx, .xls, and .csv files up to 10MB
              </p>
            </div>

            {/* Import Mode Options */}
            <div>
              <label style={{ display: 'block', fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 500 }}>
                Import Action
              </label>
              <select
                className="form-input"
                value={mode}
                onChange={e => setMode(e.target.value as any)}
              >
                <option value="create_new">Create as a New Family Tree</option>
                <option value="replace">Replace an Existing Family Tree</option>
                <option value="append">Append Members to an Existing Family</option>
              </select>
            </div>

            {/* Target Family selector (if replace or append) */}
            {mode !== 'create_new' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 500 }}>
                  Target Family
                </label>
                <select
                  className="form-input"
                  value={targetFamilyId}
                  onChange={e => setTargetFamilyId(e.target.value)}
                >
                  {families.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.members.length} members)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Feedback Message */}
            {message && (
              <div
                style={{
                  padding: '1rem',
                  borderRadius: '10px',
                  background: message.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                  color: message.type === 'success' ? '#34d399' : '#fb7185',
                  border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {message.type === 'success' ? <FiCheckCircle /> : <FiAlertTriangle />}
                {message.text}
              </div>
            )}

            {!currentUser && (
              <div
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: 'var(--accent-gold)',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <span>
                  <FiLock /> Admin login required to save uploads.
                </span>
                <button
                  type="button"
                  onClick={() => router.push('/login')}
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                >
                  Log In
                </button>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-rose"
              style={{ width: '100%', padding: '0.85rem', fontSize: '1rem' }}
              disabled={loading || !file}
            >
              {loading ? 'Processing Spreadsheet...' : 'Import Family Tree Now'}
            </button>
          </form>
        </div>

        {/* Right Card: Template & Format Guide */}
        <div className="glassmorphism" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
              Sample Spreadsheet Template
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Download our ready-to-use Excel template pre-filled with multiple generations, couple relationships, and color-coded gender formatting.
            </p>
          </div>

          <button
            onClick={downloadSampleTemplate}
            className="btn btn-secondary"
            style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem', gap: '0.6rem' }}
          >
            <FiDownload style={{ color: 'var(--accent-gold)' }} />
            Download Sample Excel Template (.xlsx)
          </button>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
              Required & Optional Columns
            </h3>
            <ul style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.8, paddingLeft: '1.25rem' }}>
              <li>
                <strong style={{ color: '#f8fafc' }}>id:</strong> Unique identifier (e.g. MEM-001)
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>first_name:</strong> Given name (required)
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>last_name:</strong> Family surname
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>gender:</strong> &apos;male&apos; (Sapphire blue) or &apos;female&apos; (Ruby rose)
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>generation:</strong> Generation tier (1, 2, 3, 4)
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>is_adopted:</strong> &apos;yes&apos; or &apos;no&apos; (creates distinct adopted badge & branch styling)
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>spouse_id:</strong> ID of spouse (places them side-by-side)
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>father_id & mother_id:</strong> IDs of parents
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>birth_date:</strong> YYYY-MM-DD
              </li>
              <li>
                <strong style={{ color: '#f8fafc' }}>occupation & bio:</strong> Career and memories
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Real-time Preview Table if file loaded */}
      {previewRows.length > 0 && (
        <div className="glassmorphism" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1.3rem' }}>Spreadsheet Preview</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Showing the first {previewRows.length} extracted rows from &quot;{file?.name}&quot;
              </p>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <FiCheckCircle /> Valid Excel Structure
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '0.75rem' }}>ID</th>
                  <th style={{ padding: '0.75rem' }}>Name</th>
                  <th style={{ padding: '0.75rem' }}>Gender</th>
                  <th style={{ padding: '0.75rem' }}>Gen</th>
                  <th style={{ padding: '0.75rem' }}>Birth Date</th>
                  <th style={{ padding: '0.75rem' }}>Spouse</th>
                  <th style={{ padding: '0.75rem' }}>Profession</th>
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, idx) => {
                  const firstName = row.first_name || row.firstName || row['First Name'] || 'Unnamed';
                  const lastName = row.last_name || row.lastName || row['Last Name'] || '';
                  const gender = (row.gender || row.Gender || 'male').toLowerCase();
                  const isMale = gender.startsWith('m');
                  const isFemale = gender.startsWith('f');

                  return (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                        background: idx % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                        {row.id || row.ID || `ROW-${idx + 1}`}
                      </td>
                      <td style={{ padding: '0.75rem', fontWeight: 600 }}>
                        {firstName} {lastName}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <span
                            className={isMale ? 'gender-badge-male' : isFemale ? 'gender-badge-female' : ''}
                            style={{
                              padding: '0.2rem 0.55rem',
                              borderRadius: '10px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            {isMale ? '♂ Male' : isFemale ? '♀ Female' : gender}
                          </span>
                          {(String(row.is_adopted).toLowerCase() === 'yes' ||
                            String(row.is_adopted).toLowerCase() === 'true' ||
                            String(row.adopted).toLowerCase() === 'yes') && (
                            <span className="adopted-badge" style={{ padding: '0.15rem 0.45rem', fontSize: '0.68rem' }}>
                              🌿 Adopted
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        Gen {row.generation || row.Generation || 1}
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                        {row.birth_date || row.birthDate || row['Birth Date'] || '-'}
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                        {row.spouse_id || row.spouseId || row['Spouse ID'] || '-'}
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                        {row.occupation || row.Occupation || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
