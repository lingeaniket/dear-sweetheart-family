'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { FiX, FiCalendar, FiFeather, FiHeart, FiArrowRight } from 'react-icons/fi';

const ThreeLogoCanvas = dynamic(() => import('./ThreeLogoCanvas'), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '310px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="cinematic-spotlight-glow" style={{ width: '180px', height: '180px' }} />
    </div>
  ),
});

// Full-Modal Glitter Stars distributed across the entire card
const MODAL_STARS = [
  // Top header zone
  { top: '4%', left: '8%', size: 14, type: 'cross', color: '#fef08a', delay: '0.2s', dur: '3.2s' },
  { top: '7%', left: '26%', size: 4, type: 'dot', color: '#ffffff', delay: '1.1s', dur: '2.4s' },
  { top: '3%', right: '22%', size: 5, type: 'dot', color: '#f472b6', delay: '0.7s', dur: '3.8s' },
  { top: '6%', right: '10%', size: 15, type: 'cross', color: '#ffffff', delay: '1.5s', dur: '2.9s' },
  
  // Upper presentation banner zone
  { top: '14%', left: '5%', size: 5, type: 'diamond', color: '#fef08a', delay: '0.4s', dur: '3.5s' },
  { top: '17%', left: '18%', size: 3, type: 'dot', color: '#ffffff', delay: '1.9s', dur: '2.2s' },
  { top: '13%', right: '16%', size: 4, type: 'dot', color: '#fbbf24', delay: '0.9s', dur: '2.7s' },
  { top: '18%', right: '6%', size: 12, type: 'cross', color: '#f472b6', delay: '2.1s', dur: '3.3s' },

  // Logo flanks zone
  { top: '26%', left: '4%', size: 14, type: 'cross', color: '#ffffff', delay: '0.5s', dur: '2.8s' },
  { top: '32%', left: '9%', size: 4, type: 'dot', color: '#fef08a', delay: '1.4s', dur: '3.1s' },
  { top: '28%', right: '5%', size: 16, type: 'cross', color: '#fef08a', delay: '1.8s', dur: '3.6s' },
  { top: '36%', right: '10%', size: 4, type: 'diamond', color: '#ffffff', delay: '0.3s', dur: '2.5s' },

  // Center / Logo mid zone
  { top: '44%', left: '5%', size: 5, type: 'dot', color: '#f472b6', delay: '2.3s', dur: '3.4s' },
  { top: '50%', left: '11%', size: 13, type: 'cross', color: '#fbbf24', delay: '0.8s', dur: '2.6s' },
  { top: '46%', right: '6%', size: 14, type: 'cross', color: '#ffffff', delay: '1.2s', dur: '3.7s' },
  { top: '53%', right: '11%', size: 4, type: 'dot', color: '#fef08a', delay: '2.0s', dur: '2.8s' },

  // Lower / Author credits zone
  { top: '63%', left: '5%', size: 13, type: 'cross', color: '#fef08a', delay: '1.6s', dur: '3.0s' },
  { top: '67%', left: '15%', size: 4, type: 'dot', color: '#ffffff', delay: '0.6s', dur: '2.3s' },
  { top: '62%', right: '6%', size: 15, type: 'cross', color: '#f472b6', delay: '2.4s', dur: '3.5s' },
  { top: '68%', right: '14%', size: 4, type: 'diamond', color: '#fbbf24', delay: '1.0s', dur: '2.9s' },

  // Release badge zone
  { top: '75%', left: '6%', size: 4, type: 'dot', color: '#f472b6', delay: '0.9s', dur: '3.2s' },
  { top: '78%', left: '16%', size: 12, type: 'cross', color: '#ffffff', delay: '1.7s', dur: '2.7s' },
  { top: '76%', right: '7%', size: 13, type: 'cross', color: '#fef08a', delay: '0.4s', dur: '3.6s' },
  { top: '80%', right: '16%', size: 4, type: 'dot', color: '#ffffff', delay: '2.2s', dur: '2.4s' },

  // Bottom CTA button zone
  { top: '86%', left: '7%', size: 14, type: 'cross', color: '#fbbf24', delay: '1.3s', dur: '3.1s' },
  { top: '91%', left: '20%', size: 4, type: 'dot', color: '#fef08a', delay: '0.5s', dur: '2.6s' },
  { top: '89%', right: '18%', size: 3, type: 'dot', color: '#ffffff', delay: '1.8s', dur: '2.8s' },
  { top: '92%', right: '7%', size: 13, type: 'cross', color: '#f472b6', delay: '2.5s', dur: '3.3s' },
  { top: '96%', left: '50%', size: 5, type: 'diamond', color: '#fef08a', delay: '1.1s', dur: '2.9s' },
];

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

        {/* Full-Modal Starlight & Glitter Starfield covering whole modal card */}
        <div className="cinematic-starlight-field">
          {MODAL_STARS.map((star, idx) => {
            if (star.type === 'cross') {
              return (
                <div
                  key={idx}
                  className="cinematic-star-cross"
                  style={{
                    top: star.top,
                    left: star.left,
                    right: star.right,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    color: star.color,
                    animationDelay: star.delay,
                    animationDuration: star.dur,
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: '100%', height: '100%' }}>
                    <path d="M12 0 L14 9 L23 12 L14 15 L12 24 L10 15 L1 12 L10 9 Z" />
                  </svg>
                </div>
              );
            }
            if (star.type === 'diamond') {
              return (
                <div
                  key={idx}
                  className="cinematic-star-diamond"
                  style={{
                    top: star.top,
                    left: star.left,
                    right: star.right,
                    width: `${star.size}px`,
                    height: `${star.size}px`,
                    background: star.color,
                    color: star.color,
                    animationDelay: star.delay,
                    animationDuration: star.dur,
                  }}
                />
              );
            }
            return (
              <div
                key={idx}
                className="cinematic-sparkle-dot"
                style={{
                  top: star.top,
                  left: star.left,
                  right: star.right,
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  background: star.color,
                  boxShadow: `0 0 10px ${star.color}`,
                  animationDelay: star.delay,
                  animationDuration: star.dur,
                }}
              />
            );
          })}
        </div>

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

        {/* Pure 3D Procedural Calligraphy Stroke Logo Reveal */}
        <div className="cinematic-logo-container">
          <ThreeLogoCanvas />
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

        {/* Action Button - appears once services are loaded */}
        {!isLoading && (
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
