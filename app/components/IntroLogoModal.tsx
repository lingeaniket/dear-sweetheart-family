'use client';
import React, { useEffect, useState } from 'react';
import { FiX, FiCalendar, FiFeather, FiHeart, FiArrowRight } from 'react-icons/fi';

interface IntroLogoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function IntroLogoModal({ isOpen, onClose }: IntroLogoModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted || !isOpen) return null;

  return (
    <div
      className="cinematic-modal-overlay"
      onClick={onClose}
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

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            zIndex: 10,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(244, 63, 94, 0.25)';
            e.currentTarget.style.color = '#fff';
            e.currentTarget.style.borderColor = 'rgba(244, 63, 94, 0.5)';
            e.currentTarget.style.transform = 'scale(1.08)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            e.currentTarget.style.color = 'var(--text-secondary)';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.18)';
            e.currentTarget.style.transform = 'scale(1)';
          }}
          title="Close"
          aria-label="Close modal"
        >
          <FiX style={{ fontSize: '1.25rem' }} />
        </button>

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

        {/* Action Button to close / enter */}
        <button
          type="button"
          onClick={onClose}
          className="btn btn-rose cinematic-cta-btn"
        >
          <span>Enter Family Tree</span>
          <FiArrowRight style={{ fontSize: '1.1rem' }} />
        </button>
      </div>
    </div>
  );
}
