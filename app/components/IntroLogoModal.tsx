'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { FiX, FiCalendar, FiFeather, FiHeart, FiArrowRight } from 'react-icons/fi';

interface IntroLogoModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading?: boolean;
}

export default function IntroLogoModal({ isOpen, onClose, isLoading = false }: IntroLogoModalProps) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape key (only when loaded)
  useEffect(() => {
    if (!isOpen || isLoading) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!mounted || !isOpen) return null;

  const handleEnterFamilyTree = () => {
    onClose();
    if (pathname !== '/') {
      router.push('/');
    }
  };

  const handleOverlayClick = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <div
      className="cinematic-modal-overlay"
      onClick={handleOverlayClick}
    >
      <div
        className="glassmorphism cinematic-modal-card"
        onClick={e => e.stopPropagation()}
      >
        {/* Ambient Warm & Romantic Theatrical Spotlight behind Title */}
        <div className="cinematic-spotlight-glow" />

        {/* Ambient Film Dust / Cinema Sparkle Particles */}
        <div
          className="cinematic-sparkle-dot"
          style={{ top: '18%', left: '12%', animationDelay: '0.2s', width: '5px', height: '5px' }}
        />
        <div
          className="cinematic-sparkle-dot"
          style={{ top: '24%', right: '14%', animationDelay: '1.1s', width: '7px', height: '7px', background: '#f472b6' }}
        />
        <div
          className="cinematic-sparkle-dot"
          style={{ top: '48%', left: '10%', animationDelay: '2.1s', width: '6px', height: '6px' }}
        />
        <div
          className="cinematic-sparkle-dot"
          style={{ top: '56%', right: '12%', animationDelay: '1.6s', width: '5px', height: '5px', background: '#fef08a' }}
        />

        {/* Close Button - appears only after db connection and all other services load */}
        {!isLoading && (
          <button
            type="button"
            onClick={onClose}
            className="cinematic-close-btn"
            title="Close"
            aria-label="Close modal"
          >
            <FiX style={{ fontSize: '1.25rem' }} />
          </button>
        )}

        {/* Theatrical Presentation Banner above Dear Sweetheart Logo */}
        <div className="cinematic-presents-banner">
          <div className="cinematic-studios-text">
            Tejanish Studios with Editzbyaniket
          </div>
          <div className="cinematic-presents-text">
            presents
          </div>
        </div>

        {/* Cinematic Title Logo with Light Shimmer Sweep & Floating Breathing Motion */}
        <div className="cinematic-logo-container">
          <img
            src="/Dear-sweetheart-logo.png"
            alt="Dear Sweetheart"
            className="cinematic-logo-img"
          />
          {/* Gleaming theatrical light sweep beam traversing across the calligraphy */}
          <div className="cinematic-shimmer-sweep" />
        </div>

        {/* Staggered Cinematic Credits Below Title */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.9rem', width: '100%', zIndex: 2 }}>
          {/* "written by Aniket Arun Linge" */}
          <div className="cinematic-author-credit">
            <FiFeather style={{ color: '#f59e0b', fontSize: '1.25rem', flexShrink: 0, filter: 'drop-shadow(0 0 6px rgba(245, 158, 11, 0.6))' }} />
            <span>written by <strong style={{ color: '#fef08a', textShadow: '0 0 12px rgba(254, 240, 138, 0.4)' }}>Aniket Arun Linge</strong></span>
          </div>

          {/* "Releasing on 14th Feb, 2027" */}
          <div className="cinematic-release-badge">
            <FiCalendar style={{ color: '#fb7185', fontSize: '1.15rem' }} />
            <span>Releasing on <strong style={{ color: '#ffffff', textShadow: '0 0 10px rgba(255,255,255,0.5)' }}>14th Feb, 2027</strong></span>
            <FiHeart style={{ color: '#fb7185', fontSize: '1.1rem', fill: 'rgba(244, 63, 94, 0.5)' }} />
          </div>
        </div>

        {/* Action Button or Services Loading Status */}
        {isLoading ? (
          <div className="cinematic-loading-box">
            <div className="cinematic-loading-spinner" />
            <span className="cinematic-loading-text">
              Connecting database &amp; loading services...
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleEnterFamilyTree}
            className="btn btn-rose cinematic-cta-btn"
          >
            <span>Enter Family Tree</span>
            <FiArrowRight style={{ fontSize: '1.1rem' }} />
          </button>
        )}
      </div>
    </div>
  );
}
