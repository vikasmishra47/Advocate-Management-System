import { useEffect, useMemo, useState } from 'react';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'framer-motion';
import {
  IconAddressBook,
  IconBuildingBank,
  IconCalendar,
  IconEdit,
  IconFileText,
  IconFolder,
  IconLayoutGrid,
  IconPercentage,
  IconPlus,
  IconReceiptTax,
  IconSearch,
  IconUsers,
  IconListDetails,
  IconChartBar,
  IconScale,
  IconTable,
} from '@tabler/icons-react';
import { DURATION, EASE } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { getCases } from '../services/caseService';
import { getClients } from '../services/clientService';
import { getDrafts } from '../services/draftService';

const PAGES = [
  { to: '/', label: 'Dashboard', icon: IconLayoutGrid },
  { to: '/cases', label: 'Cases', icon: IconFolder },
  { to: '/clients', label: 'Clients', icon: IconAddressBook },
  { to: '/drafts', label: 'Drafts', icon: IconEdit },
  { to: '/research', label: 'Legal research', icon: IconScale, keywords: 'judgment research kanoon manupatra scc statute citation' },
  { to: '/research/saved', label: 'Saved research', icon: IconScale, keywords: 'folder precedents bookmark' },
  { to: '/research/statutes', label: 'Statute browser', icon: IconScale, keywords: 'ipc crpc cpc evidence ni act hma' },
  { to: '/registry', label: 'Registry', icon: IconBuildingBank },
  { to: '/rate-tables', label: 'Update rates', icon: IconTable, keywords: 'stamp duty court fee tax gazette' },
  { to: '/itr', label: 'ITR', icon: IconReceiptTax },
  { to: '/gst', label: 'GST', icon: IconPercentage },
  { to: '/documents', label: 'Document', icon: IconFileText, keywords: 'document documents files vault' },
  { to: '/calendar', label: 'Calendar', icon: IconCalendar },
  { to: '/cause-list', label: 'Cause list', icon: IconListDetails },
  { to: '/reports', label: 'Reports', icon: IconChartBar },
  { to: '/delegations', label: 'Delegations', icon: IconUsers },
];

const ACTIONS = [
  { id: 'new-case', label: 'New case', icon: IconPlus },
  { id: 'add-client', label: 'Add client', icon: IconPlus },
  { id: 'generate-draft', label: 'Generate draft', icon: IconPlus },
  { id: 'add-hearing', label: 'Add hearing', icon: IconPlus },
];

export default function CommandPalette({ open, onClose, onNavigate, onAction }) {
  const reduce = usePrefersReducedMotion();
  const { isMobile } = useBreakpoint();
  const [query, setQuery] = useState('');
  const [cases, setCases] = useState([]);
  const [clients, setClients] = useState([]);
  const [drafts, setDrafts] = useState([]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }
    let cancelled = false;
    Promise.all([getCases().catch(() => []), getClients().catch(() => []), getDrafts().catch(() => [])]).then(
      ([c, cl, d]) => {
        if (cancelled) return;
        setCases(c || []);
        setClients(cl || []);
        setDrafts(d || []);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const searchHits = useMemo(() => {
    if (!q) return [];
    const hits = [];
    cases.forEach((item) => {
      const title = item.title || '';
      const number = item.caseNumber || '';
      const client = item.client?.name || '';
      const hay = `${title} ${number} ${client}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `case-${item._id}`,
          label: `${client || 'Case'} — ${title}`,
          hint: number,
          to: '/cases',
        });
      }
    });
    clients.forEach((item) => {
      if (String(item.name || '').toLowerCase().includes(q)) {
        hits.push({
          id: `client-${item._id}`,
          label: item.name,
          hint: item.email || item.phone,
          to: '/clients',
        });
      }
    });
    drafts.forEach((item) => {
      if (String(item.title || '').toLowerCase().includes(q)) {
        hits.push({
          id: `draft-${item._id}`,
          label: item.title,
          hint: item.status,
          to: '/drafts',
        });
      }
    });
    return hits.slice(0, 12);
  }, [q, cases, clients, drafts]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={`cmd-backdrop${isMobile ? ' is-sheet' : ''}`}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : DURATION.fast, ease: EASE }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
        >
          <motion.div
            className={`cmd-dialog${isMobile ? ' sheet' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={isMobile ? 'Search' : 'Command palette'}
            initial={reduce ? false : isMobile ? { y: '100%' } : { opacity: 0, scale: 0.97 }}
            animate={isMobile ? { y: 0, opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : isMobile ? { y: '100%' } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: reduce ? 0 : isMobile ? 0.28 : DURATION.fast, ease: EASE }}
          >
            {isMobile ? <div className="sheet-handle" aria-hidden="true" /> : null}
            <Command label="Command palette" loop>
              <div className="cmd-input-wrap">
                <IconSearch size={16} />
                <Command.Input value={query} onValueChange={setQuery} placeholder="Search pages, actions, cases…" />
              </div>
              <Command.List className="cmd-list">
                <Command.Empty className="cmd-empty">No matching commands</Command.Empty>
                <Command.Group heading="Navigate" className="cmd-group">
                  {PAGES.map((page) => (
                    <Command.Item
                      key={`${page.to}-${page.label}`}
                      value={`${page.label} ${page.keywords || ''} ${page.to}`}
                      onSelect={() => {
                        onNavigate(page.to);
                        onClose();
                      }}
                    >
                      <page.icon size={15} stroke={1.6} />
                      <span>{page.label}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
                <Command.Group heading="Actions" className="cmd-group">
                  {ACTIONS.map((action) => (
                    <Command.Item
                      key={action.id}
                      value={action.label}
                      onSelect={() => {
                        onAction(action.id);
                        onClose();
                      }}
                    >
                      <action.icon size={15} stroke={1.6} />
                      <span>{action.label}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
                {searchHits.length ? (
                  <Command.Group heading="Search results" className="cmd-group">
                    {searchHits.map((hit) => (
                      <Command.Item
                        key={hit.id}
                        value={`${hit.label} ${hit.hint || ''}`}
                        onSelect={() => {
                          onNavigate(hit.to);
                          onClose();
                        }}
                      >
                        <IconSearch size={15} stroke={1.6} />
                        <span>{hit.label}</span>
                        {hit.hint ? <span className="cmd-hint">{hit.hint}</span> : null}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ) : null}
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
