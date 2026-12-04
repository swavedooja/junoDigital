import React, { Suspense } from 'react';
import { Box, CircularProgress } from '@mui/material';

// ── Critical above-fold: loaded eagerly ──────────────────────────────
import Navigation from './components/Navigation';
import HeroSection from './components/HeroSection';
import CaseStudiesSection from './components/CaseStudiesSection';

// ── Below-fold: lazy-loaded in chunks ────────────────────────────────
const DifferenceSection    = React.lazy(() => import('./components/DifferenceSection'));
const ProblemSection       = React.lazy(() => import('./components/ProblemSection'));
const ServicesSection      = React.lazy(() => import('./components/ServicesSection'));
const OperatingModelSection = React.lazy(() => import('./components/OperatingModelSection'));
const WhyJunoSection       = React.lazy(() => import('./components/WhyJunoSection'));
const PackagesSection      = React.lazy(() => import('./components/PackagesSection'));
const WhoWeWorkWithSection = React.lazy(() => import('./components/WhoWeWorkWithSection'));
const AboutSection         = React.lazy(() => import('./components/AboutSection'));
const CareersSection       = React.lazy(() => import('./components/CareersSection'));
const ContactSection       = React.lazy(() => import('./components/ContactSection'));
const Footer               = React.lazy(() => import('./components/Footer'));

// Minimal fallback — invisible spinner so layout doesn't jump
const SectionFallback = () => (
  <Box sx={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <CircularProgress size={32} color="primary" />
  </Box>
);

/** The public marketing site at "/": every section, in order. */
const LandingPage: React.FC = () => (
  <>
    <Navigation />
    <HeroSection />
    <CaseStudiesSection />
    <Suspense fallback={<SectionFallback />}>
      <DifferenceSection />
      <ProblemSection />
      <ServicesSection />
      <OperatingModelSection />
      <WhyJunoSection />
      <PackagesSection />
      <WhoWeWorkWithSection />
      <AboutSection />
      <CareersSection />
      <ContactSection />
      <Footer />
    </Suspense>
  </>
);

export default LandingPage;
