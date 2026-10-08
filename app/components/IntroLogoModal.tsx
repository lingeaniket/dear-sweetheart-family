'use client';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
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
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(3, 6, 12, 0.88)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
        animation: 'fadeIn 0.3s ease-out',
      }}
      onClick={onClose}
    >
      <div
        className="glassmorphism"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '460px',
          background: 'linear-gradient(165deg, rgba(22, 30, 49, 0.95) 0%, rgba(10, 16, 28, 0.98) 100%)',
          border: '1.5px solid rgba(245, 158, 11, 0.45)',
          borderRadius: '28px',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.85), 0 0 50px rgba(245, 158, 11, 0.22), 0 0 90px rgba(236, 72, 153, 0.18)',
          padding: '2rem 1.75rem 2.25rem 1.75rem',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.25rem',
          overflow: 'hidden',
          animation: 'modalPop 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Decorative Top Ambient Glow */}
        <div
          style={{
            position: 'absolute',
            top: '-50px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '280px',
            height: '100px',
            background: 'radial-gradient(ellipse at center, rgba(236, 72, 153, 0.35), transparent 70%)',
            pointerEvents: 'none',
          }}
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

        {/* Logo Container */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '320px',
            aspectRatio: '1 / 1',
            borderRadius: '22px',
            overflow: 'hidden',
            boxShadow: '0 12px 35px rgba(0, 0, 0, 0.6), 0 0 30px rgba(245, 158, 11, 0.18)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            background: '#070b13',
            transition: 'transform 0.3s ease',
          }}
        >
          <img
            src="/Dear-sweetheart-logo.png"
            alt="Dear Sweetheart Logo"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>

        {/* Texts Below Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem', width: '100%' }}>
          {/* "written by Aniket Arun Linge" */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '1.15rem',
              fontWeight: 700,
              letterSpacing: '0.02em',
              color: 'var(--text-primary)',
              textShadow: '0 2px 10px rgba(0,0,0,0.5)',
            }}
          >
            <FiFeather style={{ color: 'var(--accent-gold)', fontSize: '1.1rem' }} />
            <span>written by <strong style={{ color: '#fef08a' }}>Aniket Arun Linge</strong></span>
          </div>

          {/* "Releasing on 14th Feb, 2027" */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.45rem 1.15rem',
              borderRadius: '25px',
              background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.22) 0%, rgba(244, 63, 94, 0.15) 100%)',
              border: '1px solid rgba(236, 72, 153, 0.45)',
              color: '#fbcfe8',
              fontSize: '0.98rem',
              fontWeight: 700,
              boxShadow: '0 4px 18px rgba(236, 72, 153, 0.25)',
              letterSpacing: '0.03em',
            }}
          >
            <FiCalendar style={{ color: '#fb7185', fontSize: '1rem' }} />
            <span>Releasing on <strong style={{ color: '#fff' }}>14th Feb, 2027</strong></span>
            <FiHeart style={{ color: '#fb7185', fontSize: '0.95rem' }} />
          </div>
        </div>

        {/* Action Button to close / enter */}
        <button
          type="button"
          onClick={onClose}
          className="btn btn-rose"
          style={{
            marginTop: '0.35rem',
            width: '100%',
            maxWidth: '260px',
            padding: '0.65rem 1.25rem',
            fontSize: '0.92rem',
            fontWeight: 700,
            borderRadius: '25px',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(244, 63, 94, 0.4)',
          }}
        >
          <span>Enter Family Tree</span>
          <FiArrowRight />
        </button>
      </div>
    </div>
  );
}
