'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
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

        {/* Cinematic Title Logo with Handwritten Ink Reveal & Floating Breathing Motion */}
        <div className="cinematic-logo-container">
          <svg
            viewBox="0 0 1254 1254"
            className="cinematic-logo-svg"
            style={{ width: '100%', height: 'auto', maxHeight: '310px', display: 'block' }}
          >
            <defs>
              <mask id="handwritten-logo-mask" maskUnits="userSpaceOnUse">
                {/* Stroke 1A: Writing the stem & initial curve of D in "Dear" */}
                <motion.path
                  d="M 220 250 C 260 230, 340 230, 420 280 C 500 340, 450 480, 320 520 C 220 540, 140 460, 180 340 C 220 240, 340 230, 460 250"
                  fill="none"
                  stroke="white"
                  strokeWidth="160"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: [0.35, 0.1, 0.25, 1], delay: 0.2 }}
                />

                {/* Stroke 1B: Flowing through "ear" in "Dear" */}
                <motion.path
                  d="M 460 320 C 560 240, 680 280, 760 420 C 820 400, 900 380, 980 420 C 1020 420, 1080 440, 1150 460"
                  fill="none"
                  stroke="white"
                  strokeWidth="160"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, ease: [0.35, 0.1, 0.25, 1], delay: 0.85 }}
                />

                {/* Stroke 2A: The capital S loop in "Sweetheart" */}
                <motion.path
                  d="M 60 920 C 100 800, 180 640, 280 640 C 340 640, 360 740, 260 840 C 180 920, 140 1020, 220 1040 C 300 1040, 380 960, 420 860"
                  fill="none"
                  stroke="white"
                  strokeWidth="160"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.85, ease: [0.35, 0.1, 0.25, 1], delay: 1.4 }}
                />

                {/* Stroke 2B: Flowing cursive "weet" in "Sweetheart" */}
                <motion.path
                  d="M 400 860 C 480 820, 540 820, 600 840 C 660 760, 720 740, 780 840 C 820 760, 860 720, 900 820"
                  fill="none"
                  stroke="white"
                  strokeWidth="160"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, ease: [0.35, 0.1, 0.25, 1], delay: 1.85 }}
                />

                {/* Stroke 2C: Flowing cursive "heart" & end flourish */}
                <motion.path
                  d="M 900 820 C 960 800, 1020 800, 1080 840 C 1120 780, 1180 740, 1240 760"
                  fill="none"
                  stroke="white"
                  strokeWidth="160"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, ease: [0.35, 0.1, 0.25, 1], delay: 2.3 }}
                />

                {/* Stroke 2D: Crossbar flourish on "t" */}
                <motion.path
                  d="M 680 730 L 920 730"
                  fill="none"
                  stroke="white"
                  strokeWidth="140"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut", delay: 2.7 }}
                />

                {/* Full Unmask Failsafe: Ensures 100% of entire calligraphy is permanently uncovered */}
                <motion.rect
                  x="0"
                  y="0"
                  width="1254"
                  height="1254"
                  fill="white"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 3.0 }}
                />
              </mask>
            </defs>

            {/* The Clean Calligraphy Logo masked by the handwritten stroke reveal */}
            <image
              href="/Dear-sweetheart-logo.png"
              width="1254"
              height="1254"
              mask="url(#handwritten-logo-mask)"
              preserveAspectRatio="xMidYMid meet"
              className="cinematic-logo-img"
            />
          </svg>

          {/* Animated Golden Ink Nib Spark Particle tracing the handwriting */}
          <motion.div
            className="cinematic-ink-spark"
            initial={{ opacity: 0, x: '20%', y: '25%' }}
            animate={{
              opacity: [0, 1, 1, 0.9, 1, 0],
              x: ['20%', '35%', '85%', '10%', '65%', '95%'],
              y: ['25%', '20%', '38%', '75%', '68%', '62%'],
              scale: [0.8, 1.4, 1.2, 1.5, 1.3, 0],
            }}
            transition={{
              duration: 3.1,
              times: [0, 0.1, 0.35, 0.5, 0.85, 1],
              ease: 'easeInOut',
              delay: 0.2,
            }}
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
