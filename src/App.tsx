import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  AdminSessionState,
  DEFAULT_FOUNDER_PROFILE,
  DEFAULT_INSTITUTION_SETTINGS,
  DEFAULT_PUBLIC_BANK_DETAILS,
  EMPTY_ROTATION_SCHEDULE,
  FounderInstitutionProfile,
  InstitutionSettings,
  InstitutionVideo,
  PublicBankDetails,
  RotationSchedule,
} from './types/application';
import {
  fetchPublicBootstrap,
  fetchPublicRotation,
} from './services/portalApi';
import {
  getRouteSeoMetadata,
  PortalRoutePath,
  resolvePortalRoute,
} from './utils/seoData';
import { AboutContactSection } from './components/AboutContactSection';
import { AboutPage } from './components/AboutPage';
import { AdminPanel } from './components/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FounderHistorySection } from './components/FounderHistorySection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { NotFoundPage } from './components/NotFoundPage';
import { RotationStatusSection } from './components/RotationStatusSection';
import { VideoGallerySection } from './components/VideoGallerySection';
import { WaterApplicationSection } from './components/WaterApplicationSection';

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<PortalRoutePath>(() => {
    const initial = resolvePortalRoute(window.location.pathname);
    // Unauthenticated visitors opening any /admin URL are redirected to /admin/login immediately
    if (initial === '/admin') {
      window.history.replaceState({}, '', '/admin/login');
      return '/admin/login';
    }
    return initial;
  });
  const [settings, setSettings] = useState<InstitutionSettings>(DEFAULT_INSTITUTION_SETTINGS);
  const [rotationSchedule, setRotationSchedule] = useState<RotationSchedule>(
    EMPTY_ROTATION_SCHEDULE
  );
  const [videos, setVideos] = useState<InstitutionVideo[]>([]);
  const [bankDetails, setBankDetails] = useState<PublicBankDetails>(DEFAULT_PUBLIC_BANK_DETAILS);
  const [founderProfile, setFounderProfile] = useState<FounderInstitutionProfile>(
    DEFAULT_FOUNDER_PROFILE
  );
  // Admin session token lives strictly in React memory (never localStorage)
  const [adminSession, setAdminSession] = useState<AdminSessionState | null>(null);

  useEffect(() => {
    let active = true;
    void fetchPublicBootstrap().then((data) => {
      if (!active) return;
      setSettings(data.settings);
      setRotationSchedule(data.rotationSchedule);
      setVideos(data.videos);
      if (data.bankDetails) setBankDetails(data.bankDetails);
      if (data.founderProfile) setFounderProfile(data.founderProfile);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(resolvePortalRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Enforce admin route protection: redirect unauthenticated /admin access to /admin/login,
  // and move authenticated admins from /admin/login to /admin
  useEffect(() => {
    if (currentRoute === '/admin' && !adminSession) {
      if (window.location.pathname !== '/admin/login') {
        window.history.replaceState({}, '', '/admin/login');
      }
      setCurrentRoute('/admin/login');
    } else if (currentRoute === '/admin/login' && adminSession && !adminSession.mustChangePassword) {
      if (window.location.pathname !== '/admin') {
        window.history.replaceState({}, '', '/admin');
      }
      setCurrentRoute('/admin');
    }
  }, [currentRoute, adminSession]);

  // Keep document title, description, and canonical synced on SPA route transitions
  useEffect(() => {
    const seo = getRouteSeoMetadata(currentRoute);
    document.title = seo.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', seo.description);
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', `${window.location.origin}${seo.canonicalPath}`);
    }
  }, [currentRoute]);

  // Live poll rotation schedule every 15 seconds while viewing homepage so Admin updates reflect automatically without page refresh
  useEffect(() => {
    if (currentRoute !== '/') return;
    const intervalId = window.setInterval(() => {
      void fetchPublicRotation()
        .then((next) => setRotationSchedule(next))
        .catch(() => {});
    }, 15000);
    return () => window.clearInterval(intervalId);
  }, [currentRoute]);

  const handleNavigatePath = useCallback(
    (targetPath: string, hash?: string) => {
      const nextRoute = resolvePortalRoute(targetPath);
      const nextUrl = hash ? `${targetPath}${hash}` : targetPath;
      if (window.location.pathname !== targetPath || window.location.hash !== (hash || '')) {
        window.history.pushState({}, '', nextUrl);
      }
      setCurrentRoute(nextRoute);

      if (hash) {
        window.setTimeout(() => {
          const el = document.querySelector(hash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 90);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[#FAF8EF] text-[#202820]">
          <Header
            currentRoute={currentRoute}
            onNavigatePath={handleNavigatePath}
            whatsappNumber={settings.whatsappNumber}
          />

          <main className="flex-1">
            {currentRoute === '/' && (
              <>
                <HeroSection />
                <RotationStatusSection schedule={rotationSchedule} />
                <FounderHistorySection profile={founderProfile} />
                <VideoGallerySection videos={videos} />
                <WaterApplicationSection settings={settings} />
                <AboutContactSection
                  settings={settings}
                  bankDetails={bankDetails}
                  onNavigatePath={handleNavigatePath}
                />
              </>
            )}

            {currentRoute === '/about' && (
              <AboutPage
                settings={settings}
                bankDetails={bankDetails}
                founderProfile={founderProfile}
                onNavigatePath={handleNavigatePath}
              />
            )}

            {(currentRoute === '/admin' || currentRoute === '/admin/login') && (
              <AdminPanel
                session={adminSession}
                onSessionChanged={setAdminSession}
                settings={settings}
                onSettingsUpdated={setSettings}
                rotationSchedule={rotationSchedule}
                onRotationUpdated={setRotationSchedule}
                onPublicVideosChanged={setVideos}
                bankDetails={bankDetails}
                onBankUpdated={setBankDetails}
                founderProfile={founderProfile}
                onFounderUpdated={setFounderProfile}
              />
            )}

            {currentRoute === '/404' && (
              <NotFoundPage onNavigatePath={handleNavigatePath} />
            )}
          </main>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}

