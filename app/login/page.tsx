'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiHeart, FiLock, FiUser, FiCheckCircle, FiShield, FiArrowRight } from 'react-icons/fi';
import { AuthUser } from '@/lib/types';

export default function LoginPage() {
  const [username, setUsername] = useState('aniket.linge');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      // Refresh to update header and redirect
      window.location.href = '/';
    } catch (err: any) {
      setError(err.message || 'Login error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setCurrentUser(null);
      window.location.reload();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div
      style={{
        minHeight: '85vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
      }}
    >
      <div
        className="glassmorphism"
        style={{
          padding: '2.75rem 2.5rem',
          width: '100%',
          maxWidth: '460px',
          background: 'rgba(13, 21, 35, 0.92)',
        }}
      >
        {/* Header Icon & Title */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            className="brand-icon"
            style={{ margin: '0 auto 1.25rem auto', width: '52px', height: '52px', fontSize: '1.6rem' }}
          >
            <FiLock />
          </div>
          <h2 style={{ fontSize: '1.85rem', marginBottom: '0.4rem' }}>
            Family <span className="text-gradient-romance">Manager</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Dedicated access to add, update, and manage family trees.
          </p>
        </div>

        {currentUser ? (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div
              style={{
                padding: '1.25rem',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
              }}
            >
              <FiCheckCircle style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#f8fafc', marginBottom: '0.2rem' }}>
                Already Signed In!
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                You have administrative access to edit members and upload trees.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link href="/" className="btn btn-rose" style={{ width: '100%', padding: '0.8rem' }}>
                Return to Family Trees <FiArrowRight />
              </Link>
              <Link href="/manage" className="btn btn-secondary" style={{ width: '100%', padding: '0.8rem' }}>
                Open Member Manager
              </Link>
              <button onClick={handleLogout} className="btn btn-outline" style={{ width: '100%', padding: '0.65rem' }}>
                Log Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div
                style={{
                  color: '#fb7185',
                  marginBottom: '1.5rem',
                  textAlign: 'center',
                  background: 'rgba(244, 63, 94, 0.12)',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  fontSize: '0.88rem',
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    color: 'var(--text-secondary)',
                    fontSize: '0.88rem',
                    fontWeight: 500,
                  }}
                >
                  Admin Username
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    required
                    placeholder="admin"
                    style={{ padding: '0.75rem 1rem' }}
                  />
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    color: 'var(--text-secondary)',
                    fontSize: '0.88rem',
                    fontWeight: 500,
                  }}
                >
                  Password
                </label>
                <input
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{ padding: '0.75rem 1rem' }}
                />
              </div>

              <button
                type="submit"
                className="btn btn-rose"
                style={{ width: '100%', padding: '0.85rem', fontSize: '1rem', marginTop: '0.5rem' }}
                disabled={loading}
              >
                {loading ? 'Authenticating...' : 'Sign In As Administrator'}
              </button>

              <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Family Administrator access only
                </span>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
