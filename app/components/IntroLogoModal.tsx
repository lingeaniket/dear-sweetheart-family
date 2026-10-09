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
  const [animationCompleted, setAnimationCompleted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    // Transition to interactive 3D canvas after sequential letter-by-letter reveal finishes
    const timer = setTimeout(() => {
      setAnimationCompleted(true);
    }, 6200);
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

        {/* Cinematic Title Logo with Sequential Letter-by-Letter Handwriting Reveal */}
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
                  {/* === WORD 1: DEAR === */}

                  {/* 1. Letter D: Crown flourish, stem, and sweeping belly loop */}
                  <motion.path
                    d="M 190 290 C 230 180, 360 160, 460 250 C 520 330, 460 480, 320 520 C 180 540, 140 440, 180 340 C 220 240, 340 220, 440 240"
                    fill="none"
                    stroke="white"
                    strokeWidth="240"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.65, ease: [0.35, 0.1, 0.25, 1], delay: 0.15 }}
                  />

                  {/* 2. Letter e: Connecting stroke into e loop */}
                  <motion.path
                    d="M 460 360 C 510 320, 580 310, 620 350 C 650 390, 620 440, 560 440 C 510 440, 520 380, 580 370"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35, ease: [0.35, 0.1, 0.25, 1], delay: 0.8 }}
                  />

                  {/* 3. Letter a: Oval body and downstroke of a */}
                  <motion.path
                    d="M 620 380 C 650 330, 710 320, 750 360 C 780 400, 750 450, 700 450 C 660 450, 670 400, 730 380 L 760 440"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35, ease: [0.35, 0.1, 0.25, 1], delay: 1.15 }}
                  />

                  {/* 4. Letter r: Shoulder arch and flowing tail of r */}
                  <motion.path
                    d="M 750 420 C 780 350, 840 330, 900 360 C 960 380, 1020 400, 1080 430"
                    fill="none"
                    stroke="white"
                    strokeWidth="230"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, ease: [0.35, 0.1, 0.25, 1], delay: 1.5 }}
                  />

                  {/* === WORD 2: SWEETHEART === */}

                  {/* 5. Letter S: Capital S upper flourish loop and grand lower belly */}
                  <motion.path
                    d="M 80 880 C 120 740, 200 620, 300 620 C 370 620, 360 740, 260 840 C 160 930, 120 1040, 220 1050 C 300 1050, 370 960, 410 860"
                    fill="none"
                    stroke="white"
                    strokeWidth="260"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.65, ease: [0.35, 0.1, 0.25, 1], delay: 2.1 }}
                  />

                  {/* 6. Letter w: Cursive double wave valleys */}
                  <motion.path
                    d="M 390 850 C 420 890, 450 900, 480 840 C 500 890, 530 900, 560 840"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.32, ease: [0.35, 0.1, 0.25, 1], delay: 2.75 }}
                  />

                  {/* 7. Letter e (first): Loop of first e */}
                  <motion.path
                    d="M 550 850 C 580 810, 620 810, 640 850 C 650 880, 620 900, 580 890"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: [0.35, 0.1, 0.25, 1], delay: 3.07 }}
                  />

                  {/* 8. Letter e (second): Loop of second e */}
                  <motion.path
                    d="M 630 850 C 660 810, 700 810, 720 850 C 730 880, 700 900, 660 890"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: [0.35, 0.1, 0.25, 1], delay: 3.32 }}
                  />

                  {/* 9. Letter t (first): Upward ascender and base curve */}
                  <motion.path
                    d="M 710 860 C 730 760, 760 730, 770 860 C 780 890, 800 900, 820 880"
                    fill="none"
                    stroke="white"
                    strokeWidth="230"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.28, ease: [0.35, 0.1, 0.25, 1], delay: 3.57 }}
                  />

                  {/* 10. Letter h: High arch loop and down-shoulder */}
                  <motion.path
                    d="M 800 880 C 820 740, 850 710, 870 820 C 890 870, 920 880, 940 860"
                    fill="none"
                    stroke="white"
                    strokeWidth="230"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.3, ease: [0.35, 0.1, 0.25, 1], delay: 3.85 }}
                  />

                  {/* 11. Letter e (third): Loop of third e */}
                  <motion.path
                    d="M 930 860 C 950 820, 980 820, 1000 850 C 1010 880, 980 900, 950 890"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: [0.35, 0.1, 0.25, 1], delay: 4.15 }}
                  />

                  {/* 12. Letter a (second): Oval belly and downstroke */}
                  <motion.path
                    d="M 990 860 C 1020 830, 1050 830, 1070 860 L 1070 900"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: [0.35, 0.1, 0.25, 1], delay: 4.4 }}
                  />

                  {/* 13. Letter r (second): Shoulder and tail of r */}
                  <motion.path
                    d="M 1060 880 C 1080 850, 1110 850, 1130 880"
                    fill="none"
                    stroke="white"
                    strokeWidth="220"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: [0.35, 0.1, 0.25, 1], delay: 4.65 }}
                  />

                  {/* 14. Letter t + Romantic Heart loop flourish */}
                  <motion.path
                    d="M 1120 880 C 1140 780, 1170 760, 1180 870 C 1190 810, 1220 770, 1240 820 C 1260 880, 1200 950, 1140 960"
                    fill="none"
                    stroke="white"
                    strokeWidth="240"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, ease: [0.35, 0.1, 0.25, 1], delay: 4.9 }}
                  />

                  {/* 15. The Grand Underline Ribbon Flourish traversing under Sweetheart */}
                  <motion.path
                    d="M 60 970 C 220 1150, 460 1080, 700 1000 C 940 930, 1120 1040, 1240 990"
                    fill="none"
                    stroke="white"
                    strokeWidth="260"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.6, ease: "easeOut", delay: 5.3 }}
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
                    transition={{ duration: 0.4, delay: 5.9 }}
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

          {/* Animated Golden Ink Nib Spark Particle tracing the handwriting letter-by-letter */}
          <motion.div
            className="cinematic-ink-spark"
            initial={{ opacity: 0, x: '22%', y: '24%' }}
            animate={{
              opacity: [0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
              x: [
                '22%', // D start
                '38%', // D loop
                '48%', // e
                '58%', // a
                '78%', // r
                '78%', // pause
                '15%', // S start
                '28%', // S loop
                '38%', // w
                '46%', // e1
                '52%', // e2
                '58%', // t1
                '66%', // h
                '74%', // e3
                '80%', // a2
                '86%', // r2
                '94%', // t2 + heart
                '98%', // underline ribbon end
              ],
              y: [
                '24%', // D
                '38%', // D
                '32%', // e
                '33%', // a
                '35%', // r
                '35%', // pause
                '68%', // S
                '80%', // S
                '72%', // w
                '72%', // e1
                '72%', // e2
                '70%', // t1
                '68%', // h
                '72%', // e3
                '72%', // a2
                '72%', // r2
                '70%', // t2 + heart
                '88%', // underline ribbon
              ],
              scale: [0.8, 1.4, 1.3, 1.3, 1.4, 0, 1.5, 1.4, 1.3, 1.3, 1.3, 1.4, 1.4, 1.3, 1.3, 1.3, 1.6, 0],
            }}
            transition={{
              duration: 6.0,
              times: [
                0,
                0.13,
                0.19,
                0.25,
                0.32,
                0.34,
                0.35,
                0.46,
                0.51,
                0.55,
                0.60,
                0.64,
                0.69,
                0.73,
                0.78,
                0.82,
                0.88,
                1.0,
              ],
              ease: 'easeInOut',
              delay: 0.15,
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
