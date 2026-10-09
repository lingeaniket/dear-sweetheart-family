'use client';
import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { FiX, FiCalendar, FiFeather, FiHeart, FiArrowRight } from 'react-icons/fi';

const ThreeLogoCanvas = dynamic(() => import('./ThreeLogoCanvas'), {
  ssr: false,
  loading: () => (
    <img
      src="/Dear-sweetheart-logo.png?v=2"
      alt="Dear Sweetheart"
      className="cinematic-logo-img"
      style={{ width: '100%', height: 'auto', maxHeight: '300px', objectFit: 'contain' }}
    />
  ),
});

interface IntroLogoModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading?: boolean;
}

export default function IntroLogoModal({ isOpen, onClose, isLoading = false }: IntroLogoModalProps) {
  const [mounted, setMounted] = useState(false);
  const [animationCompleted, setAnimationCompleted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    const timer = setTimeout(() => {
      setAnimationCompleted(true);
    }, 2600);
    return () => clearTimeout(timer);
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
          {animationCompleted ? (
            <ThreeLogoCanvas />
          ) : (
            <svg
              viewBox="0 0 1254 1254"
              className="cinematic-logo-svg"
              style={{ width: '100%', height: 'auto', maxHeight: '310px', display: 'block' }}
            >
              <defs>
                <mask id="handwritten-logo-mask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse">
                  {/* Stroke 1A: Writing the stem & initial curve of D in "Dear" */}
                  <motion.path
                    d="M 170 340 C 220 180, 400 160, 480 280 C 530 380, 420 540, 260 520 C 120 500, 140 320, 260 250"
                    fill="none"
                    stroke="white"
                    strokeWidth="240"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.75, ease: [0.35, 0.1, 0.25, 1], delay: 0.1 }}
                  />

                  {/* Stroke 1B: Flowing through "ear" in "Dear" */}
                  <motion.path
                    d="M 440 300 C 560 200, 720 240, 780 400 C 840 360, 940 350, 1020 400 C 1080 420, 1160 440, 1220 460"
                    fill="none"
                    stroke="white"
                    strokeWidth="240"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: [0.35, 0.1, 0.25, 1], delay: 0.65 }}
                  />

                  {/* Stroke 2A: The capital S loop in "Sweetheart" */}
                  <motion.path
                    d="M 60 920 C 100 750, 200 620, 320 620 C 400 620, 380 750, 260 860 C 160 960, 120 1060, 240 1060 C 340 1060, 420 960, 460 840"
                    fill="none"
                    stroke="white"
                    strokeWidth="260"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.75, ease: [0.35, 0.1, 0.25, 1], delay: 1.15 }}
                  />

                  {/* Stroke 2B: Flowing cursive "weet" in "Sweetheart" */}
                  <motion.path
                    d="M 420 840 C 500 780, 580 780, 640 820 C 700 740, 780 720, 840 820 C 900 740, 960 700, 1040 800"
                    fill="none"
                    stroke="white"
                    strokeWidth="260"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: [0.35, 0.1, 0.25, 1], delay: 1.5 }}
                  />

                  {/* Stroke 2C: Flowing cursive "heart" & end flourish */}
                  <motion.path
                    d="M 900 820 C 960 780, 1020 780, 1080 820 C 1140 760, 1200 720, 1240 760"
                    fill="none"
                    stroke="white"
                    strokeWidth="240"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.65, ease: [0.35, 0.1, 0.25, 1], delay: 1.85 }}
                  />

                  {/* Stroke 2D: Crossbar and underline flourish beneath Sweetheart */}
                  <motion.path
                    d="M 60 960 C 200 1150, 440 1080, 660 1010 C 880 940, 1080 1060, 1240 1000"
                    fill="none"
                    stroke="white"
                    strokeWidth="240"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: "easeOut", delay: 1.95 }}
                  />

                  {/* Full Unmask: Ensures 100% of entire calligraphy is permanently uncovered */}
                  <motion.rect
                    x="0"
                    y="0"
                    width="1254"
                    height="1254"
                    fill="white"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 2.1 }}
                  />
                </mask>
              </defs>

              {/* The Clean Calligraphy Logo masked by the handwritten stroke reveal */}
              <image
                href="/Dear-sweetheart-logo.png?v=2"
                xlinkHref="/Dear-sweetheart-logo.png?v=2"
                width="1254"
                height="1254"
                mask="url(#handwritten-logo-mask)"
                preserveAspectRatio="xMidYMid meet"
                className="cinematic-logo-img"
              />
            </svg>
          )}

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
              duration: 2.6,
              times: [0, 0.1, 0.35, 0.5, 0.85, 1],
              ease: 'easeInOut',
              delay: 0.1,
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
