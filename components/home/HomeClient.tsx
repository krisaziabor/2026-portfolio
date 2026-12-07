'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Lenis from 'lenis';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE, fadeUp as entrance } from '@/lib/entrance';
import type { Photo } from '@/lib/photos';

/* Home — the works open the page, the first photo centred in the first screen.
   The portrait and bio close the page. */

// Portrait sits on the left edge; the bio runs alongside it.
const PORTRAIT_SRC = '/gen3/portrait.png';
const PORTRAIT_WIDTH = 60;
const PORTRAIT_HEIGHT = 58;
const PORTRAIT_GAP = 20;
const BIO_WIDTH = 360;
const TEXT_X = PORTRAIT_WIDTH + PORTRAIT_GAP; // on lg+ the photos align with the bio text, not the portrait

const PHOTO_GAP = 48;
const BIO_GAP = 80; // space between the last photo and the bio

const EASE_TUPLE = [...EASE] as [number, number, number, number];

// Per-photo arrival as it scrolls into view — brisk, since there are many of them
const REVEAL_HIDDEN = { opacity: 0, y: 16, filter: 'blur(6px)' };
const REVEAL_SHOWN = { opacity: 1, y: 0, filter: 'blur(0px)' };
const REVEAL_DURATION = 0.8;

export default function HomeClient({ photos }: { photos: Photo[] }) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const photosRef = useRef<HTMLElement>(null);
  const leadRef = useRef<HTMLDivElement>(null);

  // Shared "Slow Cinema" entrance; `order` is the reveal position (photos 0, bio 1).
  const fadeUp = (order: number) => entrance(order, shouldReduceMotion);

  // Centre the caption + first photo in the first screen. Their height depends on the
  // photo's aspect ratio, so measure it once the image has loaded and hand it to CSS;
  // the padding itself is computed against svh so mobile browser chrome can't shift it.
  useEffect(() => {
    const lead = leadRef.current;
    const section = photosRef.current;
    if (!lead || !section) return;
    const img = lead.querySelector('img');
    const measure = () => {
      if (img && !(img.complete && img.naturalHeight)) return;
      section.style.setProperty('--lead-h', `${lead.offsetHeight}px`);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(lead);
    img?.addEventListener('load', measure);
    measure();
    return () => {
      ro.disconnect();
      img?.removeEventListener('load', measure);
    };
  }, []);

  // Inertial scroll. Lenis honours prefers-reduced-motion on its own.
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.07, autoRaf: true });
    return () => {
      lenis.destroy();
    };
  }, []);

  const renderPhoto = (photo: Photo, i: number) => {
    const reveal = i > 0 && !shouldReduceMotion; // the first is already on screen
    return (
      <motion.img
        key={photo.index}
        src={photo.src}
        alt={photo.title}
        loading={i < 2 ? 'eager' : 'lazy'}
        draggable={false}
        // svh, not dvh: the dynamic viewport changes as mobile browser chrome
        // shows/hides on direction change, which would resize every photo mid-scroll
        className="block h-auto max-h-[70svh] max-w-full lg:max-h-[60svh]"
        style={{ marginTop: i > 0 ? PHOTO_GAP : 0, width: 'auto' }}
        initial={reveal ? REVEAL_HIDDEN : false}
        whileInView={reveal ? REVEAL_SHOWN : undefined}
        viewport={{ once: true, margin: '0px 0px -8% 0px' }}
        transition={{ duration: REVEAL_DURATION, ease: EASE_TUPLE }}
      />
    );
  };

  return (
    <div
      className="font-[family-name:var(--font-body)] [--page-x:24px] [--photo-top:64px] md:[--page-x:50px] md:[--photo-top:36px]"
      style={{
        backgroundColor: 'var(--color-background)',
        fontSize: '16px',
        letterSpacing: '-0.025em',
        lineHeight: '1.38',
        color: 'var(--color-content)',
      }}
    >
      {/* Photo column. On lg+ it sits on the bio text's x and takes half the page;
          below that the photos need the room, so the column runs gutter to gutter.
          No titles, no years; just the pictures. Until the first photo is measured,
          --lead-h falls back to the full screen, which leaves just --photo-top. */}
      <motion.section
        ref={photosRef}
        className="w-full px-[var(--page-x)] pt-[max(var(--photo-top),calc((100svh-var(--lead-h,100svh))/2))] lg:w-1/2 lg:pl-[calc(var(--page-x)+var(--text-x))] lg:pr-0"
        style={{ ['--text-x' as string]: `${TEXT_X}px` }}
        {...fadeUp(0)}
      >
        <div ref={leadRef}>
          <p style={{ marginBottom: '16px' }}>Selected works, 2019 to 2025.</p>
          {photos[0] && renderPhoto(photos[0], 0)}
        </div>
        {photos.slice(1).map((photo, i) => renderPhoto(photo, i + 1))}
      </motion.section>

      {/* Bio — portrait on the left, text adjacent on the right, after the works */}
      <section
        className="flex items-start px-[var(--page-x)]"
        style={{ paddingTop: BIO_GAP, paddingBottom: 64 }}
      >
        <motion.div className="flex w-full items-start" style={{ gap: PORTRAIT_GAP }} {...fadeUp(1)}>
          <div
            className="relative shrink-0 overflow-hidden"
            style={{ width: PORTRAIT_WIDTH, height: PORTRAIT_HEIGHT, borderRadius: '2px' }}
          >
            <Image
              src={PORTRAIT_SRC}
              alt="Portrait of Kristopher Aziabor"
              fill
              className="object-cover"
              sizes={`${PORTRAIT_WIDTH}px`}
            />
          </div>

          <div className="min-w-0" style={{ maxWidth: BIO_WIDTH }}>
            <p>
              Making new things feel familiar and familiar things feel new,{' '}
              <span style={{ color: 'var(--color-emphasis)' }}>Kristopher Aziabor</span> is a design
              engineer tracing origins, elevating minimalism, and creating traditions of love and
              exploration.
            </p>
            <p style={{ marginTop: '1.38em' }}>
              Kris graduated from Yale University in May 2026 and now works as a Product Design
              Analyst in Asset and Wealth Management for Goldman Sachs.
            </p>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
