'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FiHeart, FiUploadCloud, FiUsers, FiLock, FiLogOut, FiMenu, FiX, FiCheckCircle } from 'react-icons/fi';
import { AuthUser } from '@/lib/types';

export default function Navbar() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.authenticated && data.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      router.push('/');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <header className="navbar">
      <Link href="/" className="nav-brand">
        <div className="brand-icon" style={{ overflow: 'hidden', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <img src="/favicon.png" alt="Dear Sweetheart Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        <div>
          <div className="brand-title">
            Dear <span className="text-gradient-romance">Sweetheart</span>
          </div>
          <div className="brand-sub">Family Tree Legacy</div>
        </div>
      </Link>

      <button
        className="mobile-nav-toggle"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label="Toggle navigation"
      >
        {mobileMenuOpen ? <FiX /> : <FiMenu />}
      </button>

      <nav className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className={`nav-link ${pathname === '/' ? 'active' : ''}`}
        >
          <FiUsers /> Family Trees
        </Link>

        {user ? (
          <>
            <Link
              href="/upload"
              onClick={() => setMobileMenuOpen(false)}
              className={`nav-link ${pathname === '/upload' ? 'active' : ''}`}
            >
              <FiUploadCloud /> Upload XLSX
            </Link>

            <Link
              href="/manage"
              onClick={() => setMobileMenuOpen(false)}
              className={`nav-link ${pathname === '/manage' ? 'active' : ''}`}
            >
              <FiCheckCircle style={{ color: '#34d399' }} /> Member Manager
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginLeft: '0.5rem' }}>
              <span className="admin-badge">
                <FiLock /> Admin Mode
              </span>
              <button
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.85rem' }}
                title="Log out"
              >
                <FiLogOut /> Logout
              </button>
            </div>
          </>
        ) : (
          <Link
            href="/login"
            onClick={() => setMobileMenuOpen(false)}
            className="btn btn-secondary"
            style={{ padding: '0.5rem 1rem', fontSize: '0.88rem' }}
          >
            <FiLock /> Admin Login
          </Link>
        )}
      </nav>
    </header>
  );
}
