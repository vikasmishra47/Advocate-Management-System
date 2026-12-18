import { lazy, Suspense, useEffect, useState } from 'react';
import { LayoutGroup } from 'framer-motion';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import ToastStack from '../components/ToastStack';
import CaseFormModal from '../components/CaseFormModal';
import ClientFormModal from '../components/ClientFormModal';
import DraftGenerateModal from '../components/DraftGenerateModal';
import HearingFormModal from '../components/HearingFormModal';
import ShortcutsOverlay from '../components/ShortcutsOverlay';
import RouteProgress from '../components/RouteProgress';
import MobileBottomNav from '../components/MobileBottomNav';
import MoreNavSheet from '../components/MoreNavSheet';
import OfflineBanner from '../components/OfflineBanner';
import PageFallback from '../components/PageFallback';
import { useApp } from '../context/AppContext';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { createClient } from '../services/clientService';
import api from '../services/api';
import { flushQueue } from '../utils/offlineQueue';

const CommandPalette = lazy(() => import('../components/CommandPalette'));

const TITLE_BY_PATH = {
  '/': 'dashboard',
  '/cases': 'cases',
  '/clients': 'clients',
  '/drafts': 'drafts',
  '/judgments': 'research',
  '/research': 'research',
  '/research/saved': 'savedResearch',
  '/research/statutes': 'statutes',
  '/registry': 'registry',
  '/rate-tables': 'rateTables',
  '/itr': 'itr',
  '/gst': 'gst',
  '/documents': 'documents',
  '/calendar': 'calendar',
  '/cause-list': 'causeList',
  '/limitations': 'limitations',
  '/reports': 'reports',
  '/delegations': 'delegations',
  '/account': 'account',
};

export default function AppLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const {
    newCaseOpen,
    setNewCaseOpen,
    clientOpen,
    setClientOpen,
    draftOpen,
    setDraftOpen,
    hearingOpen,
    setHearingOpen,
    commandOpen,
    setCommandOpen,
    shortcutsOpen,
    setShortcutsOpen,
    addToast,
    bumpData,
  } = useApp();
  const { isMobile, isTablet } = useBreakpoint();
  const [moreOpen, setMoreOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const titleKey = TITLE_BY_PATH[pathname] || 'dashboard';

  useKeyboardShortcuts();

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    function sync() {
      flushQueue(api).then(({ flushed }) => {
        if (flushed) {
          addToast(`Synced ${flushed} offline action${flushed === 1 ? '' : 's'}`, 'success');
          bumpData();
        }
      });
    }
    window.addEventListener('online', sync);
    if (navigator.onLine) sync();
    function onQueued(e) {
      addToast(e.detail?.message || 'Saved offline — will sync when you are back online', 'info');
    }
    window.addEventListener('legalhelp:queued', onQueued);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('legalhelp:queued', onQueued);
    };
  }, [addToast, bumpData]);

  function onAction(id) {
    if (id === 'new-case') setNewCaseOpen(true);
    if (id === 'add-client') setClientOpen(true);
    if (id === 'generate-draft') setDraftOpen(true);
    if (id === 'add-hearing') setHearingOpen(true);
  }

  const sidebarVariant = isTablet ? (railExpanded ? 'expanded' : 'rail') : 'full';

  return (
    <LayoutGroup>
      <div className="page">
        <div className="ambient-bg" aria-hidden="true">
          <span className="ambient-orb ambient-orb-1" />
          <span className="ambient-orb ambient-orb-2" />
        </div>
        <RouteProgress />
        <OfflineBanner />
        <div className="app-shell">
          {isMobile ? null : (
            <Sidebar
              open
              variant={sidebarVariant}
              onToggleRail={isTablet ? () => setRailExpanded((v) => !v) : undefined}
            />
          )}
          <div className="main">
            <TopBar titleKey={titleKey} />
            <main id="main" className="view-root">
              <div key={pathname} className="page-transition">
                <Outlet />
              </div>
            </main>
          </div>
        </div>
        {isMobile ? (
          <>
            <MobileBottomNav moreOpen={moreOpen} onMore={setMoreOpen} />
            <MoreNavSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
          </>
        ) : null}
        <ToastStack />
        {newCaseOpen ? <CaseFormModal onClose={() => setNewCaseOpen(false)} /> : null}
        {clientOpen ? (
          <ClientFormModal
            title="Add client"
            onClose={() => setClientOpen(false)}
            onSave={async (payload) => {
              await createClient(payload);
              addToast('Client added', 'success');
              bumpData();
            }}
          />
        ) : null}
        {draftOpen ? <DraftGenerateModal onClose={() => setDraftOpen(false)} /> : null}
        {hearingOpen ? <HearingFormModal onClose={() => setHearingOpen(false)} /> : null}
        <Suspense fallback={commandOpen ? <PageFallback /> : null}>
          <CommandPalette
            open={commandOpen}
            onClose={() => setCommandOpen(false)}
            onNavigate={navigate}
            onAction={onAction}
          />
        </Suspense>
        <ShortcutsOverlay open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    </LayoutGroup>
  );
}
