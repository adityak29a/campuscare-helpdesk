import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BookOpen, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, Copy, FileText, Filter,
  Headset, LayoutDashboard, LifeBuoy, LoaderCircle, Menu, Monitor, MoreHorizontal,
  Plus, RefreshCw, Search, Send, Settings2, ShieldCheck, Sparkles, Ticket, Download,
  Wifi, X, Zap, Printer,
} from 'lucide-react';
import { api } from './lib/api';

const STATUSES = ['All', 'Open', 'In Progress', 'Resolved'];
const CATEGORIES = ['All', 'Software', 'Hardware', 'Network', 'Account & Access', 'Other'];
const CATEGORY_ICONS = { Software: Monitor, Hardware: Settings2, Network: Wifi, 'Account & Access': ShieldCheck, Other: CircleHelp };

function formatDate(value, compact = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', compact
    ? { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short' }
    : { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

function relativeTime(value) {
  if (!value) return 'Recently';
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return 'Date unavailable';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function initials(email = '') {
  return email.split('@')[0].split(/[._-]/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'ST';
}

function useDialogAccessibility(dialogRef, onClose) {
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const previousFocus = document.activeElement;
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () => Array.from(dialog.querySelectorAll(selector))
      .filter((element) => element.getAttribute('aria-hidden') !== 'true');

    const initialFocus = dialog.querySelector('[autofocus]') || getFocusable()[0] || dialog;
    initialFocus.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHandler.current?.();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) {
        previousFocus.focus();
      }
    };
  }, [dialogRef]);
}

function StatusPill({ status }) {
  const className = status === 'Resolved' ? 'resolved' : status === 'In Progress' ? 'progress' : status === 'Open' ? 'open' : 'neutral';
  return <span className={`status-pill ${className}`}><span className="status-dot" />{status}</span>;
}

function Avatar({ email, size = 'normal' }) {
  const colors = ['lavender', 'mint', 'peach', 'blue', 'rose'];
  const tone = colors[(email?.charCodeAt(0) || 0) % colors.length];
  return <span className={`avatar ${tone} ${size}`}>{initials(email)}</span>;
}

function Sidebar({ page, setPage, mobileOpen, closeMobile, onHelp }) {
  return (
    <>
      {mobileOpen && <button className="mobile-scrim" onClick={closeMobile} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><LifeBuoy size={21} strokeWidth={2.4} /></div>
          <div><div className="brand-name">campus<span>care</span></div><div className="brand-caption">IT SERVICE DESK</div></div>
          <button className="icon-button sidebar-close" onClick={closeMobile} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          <button className={`nav-item ${page === 'overview' ? 'active' : ''}`} onClick={() => { setPage('overview'); closeMobile(); }}>
            <LayoutDashboard size={18} /><span>Overview</span><span className="nav-shortcut">⌘ 1</span>
          </button>
          <button className={`nav-item ${page === 'tickets' ? 'active' : ''}`} onClick={() => { setPage('tickets'); closeMobile(); }}>
            <Ticket size={18} /><span>All tickets</span>
          </button>
        </nav>
        <div className="sidebar-divider" />
        <div className="workspace-label">RESOURCES</div>
        <a className="nav-item nav-link" href="https://docs.frappe.io/helpdesk" target="_blank" rel="noreferrer">
          <BookOpen size={18} /><span>Helpdesk guide</span><ArrowUpRight size={13} className="external-icon" />
        </a>
        <a className="nav-item nav-link" href="https://docs.frappe.io/framework/user/en/api/rest" target="_blank" rel="noreferrer">
          <FileText size={18} /><span>API reference</span><ArrowUpRight size={13} className="external-icon" />
        </a>
        <div className="sidebar-spacer" />
        <button className="sidebar-support-card" type="button" onClick={onHelp} aria-label="Get help and support">
          <div className="support-icon"><Headset size={17} /></div>
          <div><strong>Need help?</strong><span>We're here to support you.</span></div>
          <ChevronRight size={16} />
        </button>
        <div className="profile-row">
          <div className="profile-avatar">SC</div>
          <div className="profile-meta"><strong>Support Centre</strong><span>Demo agent</span></div>
          <MoreHorizontal size={18} className="profile-more" />
        </div>
      </aside>
    </>
  );
}

function StatCard({ label, value, caption, icon: Icon, tone, trend, trendText }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top"><div className={`stat-icon ${tone}`}><Icon size={18} /></div><span className="stat-kicker">{label}</span></div>
      <div className="stat-value-row"><strong>{value ?? '—'}</strong>{trend && <span className="trend"><ArrowUpRight size={13} />{trend}</span>}</div>
      <div className="stat-foot"><span>{caption}</span>{trendText && <span className="stat-foot-right">{trendText}</span>}</div>
    </article>
  );
}

function CategoryIcon({ category }) {
  const Icon = CATEGORY_ICONS[category] || CircleHelp;
  return <span className={`category-icon ${category?.toLowerCase().replace(/[^a-z]+/g, '-') || 'other'}`}><Icon size={15} /></span>;
}

function TicketTable({ tickets, onSelect, loading, emptyText }) {
  return (
    <div className="table-wrap">
      <table className="ticket-table">
        <thead><tr><th>Ticket</th><th>Category</th><th>Requester</th><th>Status</th><th>Created</th><th aria-label="Open details" /></tr></thead>
        <tbody>
          {loading && <tr><td colSpan="6" className="table-state"><LoaderCircle className="spin" size={20} /> Loading tickets…</td></tr>}
          {!loading && tickets.length === 0 && <tr><td colSpan="6" className="table-state empty-state"><div className="empty-graphic"><Ticket size={23} /></div><strong>No tickets found</strong><span>{emptyText || 'Try changing your filters or create a new ticket.'}</span></td></tr>}
          {!loading && tickets.map((ticket) => (
            <tr key={ticket.id} tabIndex={0} aria-label={`Open ticket ${ticket.id}: ${ticket.title}`} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(ticket); } }} onClick={() => onSelect(ticket)} className="ticket-row">
              <td><div className="ticket-title-cell"><span className="ticket-id">{ticket.id}</span><strong>{ticket.title}</strong></div></td>
              <td><div className="category-cell"><CategoryIcon category={ticket.category} /><span>{ticket.category}</span></div></td>
              <td><div className="requester-cell"><Avatar email={ticket.requester_email} size="small" /><span>{ticket.requester_email}</span></div></td>
              <td><StatusPill status={ticket.status} /></td>
              <td><span className="date-cell">{formatDate(ticket.created_at, true)}</span><span className="date-relative">{relativeTime(ticket.created_at)}</span></td>
              <td><button className="row-open" aria-label={`Open ${ticket.id}`} onClick={(event) => { event.stopPropagation(); onSelect(ticket); }}><ChevronRight size={17} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActivityFeed({ events }) {
  const latest = (events || []).slice(0, 5);
  return (
    <div className="activity-list">
      {latest.length === 0 && <div className="muted-empty">New ticket activity will appear here.</div>}
      {latest.map((event, index) => (
        <div className="activity-item" key={`${event.id}-${index}`}>
          <span className={`activity-marker ${event.to_status === 'Resolved' ? 'done' : event.to_status === 'In Progress' ? 'working' : ''}`}>
            {event.to_status === 'Resolved' ? <Check size={13} /> : event.to_status === 'In Progress' ? <Activity size={13} /> : <Plus size={13} />}
          </span>
          <div className="activity-copy"><div><strong>{event.event_type === 'Ticket created' ? 'New ticket submitted' : `Ticket moved to ${event.to_status}`}</strong></div><span>{event.note || 'Status updated'} · {event.actor}</span><small>{relativeTime(event.occurred_at)}</small></div>
        </div>
      ))}
    </div>
  );
}

function CategoryBreakdown({ categories }) {
  const entries = Object.entries(categories || {}).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0) || 1;
  return (
    <div className="category-breakdown">
      {entries.length === 0 && <div className="muted-empty">Categories will appear as tickets arrive.</div>}
      {entries.map(([category, count]) => (
        <div className="category-metric" key={category}>
          <div className="category-metric-label"><span><CategoryIcon category={category} />{category}</span><strong>{count}</strong></div>
          <div className="meter-track"><div className="meter-fill" style={{ width: `${(count / total) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function CreateTicketModal({ onClose, onCreate, busy }) {
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);
  const [form, setForm] = useState({ title: '', description: '', category: 'Software', requester_email: '' });
  const [error, setError] = useState('');
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.title.trim().length < 5) return setError('Please enter a descriptive title (at least 5 characters).');
    if (form.description.trim().length < 15) return setError('Please add at least 15 characters describing the issue.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.requester_email.trim())) return setError('Enter a valid requester email address.');
    try { await onCreate({ ...form, title: form.title.trim(), description: form.description.trim(), requester_email: form.requester_email.trim() }); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={dialogRef} tabIndex={-1} className="modal-card create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
        <div className="modal-top"><div><div className="eyebrow">CAMPUS SUPPORT</div><h2 id="create-title">Create a ticket</h2><p>Tell us what's not working. We'll take it from here.</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
        <form onSubmit={submit} className="create-form">
          <label>Issue title <span className="required">*</span><input autoFocus maxLength="140" value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Unable to connect to campus Wi-Fi" /></label>
          <div className="form-grid">
            <label>Issue category <span className="required">*</span><select value={form.category} onChange={(e) => update('category', e.target.value)}>{CATEGORIES.filter((category) => category !== 'All').map((category) => <option key={category}>{category}</option>)}</select></label>
            <label>Requester email <span className="required">*</span><input type="email" value={form.requester_email} onChange={(e) => update('requester_email', e.target.value)} placeholder="name@campus.edu" /></label>
          </div>
          <label>Describe the issue <span className="required">*</span><textarea rows="5" maxLength="5000" value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="What happened? Where did it happen? What have you tried so far?" /></label>
          <div className="form-hint"><ShieldCheck size={15} /> Your request is validated by the secure CampusCare API before it reaches Helpdesk.</div>
          {error && <div className="form-error"><CircleHelp size={15} />{error}</div>}
          <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Send size={15} />} Submit ticket</button></div>
        </form>
      </section>
    </div>
  );
}

function TicketDrawer({ ticket, onClose, onTransition, busy, historySource, onNotify }) {
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);
  const [resolutionNote, setResolutionNote] = useState('');
  const [showResolve, setShowResolve] = useState(false);
  const [error, setError] = useState('');
  if (!ticket) return null;
  const copyTicketId = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(ticket.id);
      onNotify?.(`Copied ticket ID ${ticket.id}.`);
    } catch {
      onNotify?.('Clipboard access is unavailable. You can select and copy the ticket ID manually.');
    }
  };
  const canStart = ticket.status === 'Open';
  const canResolve = ticket.status === 'In Progress';
  const submitResolve = async () => {
    if (!resolutionNote.trim()) { setError('A non-blank resolution note is required.'); return; }
    setError('');
    try { await onTransition(ticket.id, { target_status: 'Resolved', resolution_note: resolutionNote.trim() }); setShowResolve(false); setResolutionNote(''); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="drawer-layer" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside ref={dialogRef} tabIndex={-1} className="ticket-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-top">
          <div className="drawer-top-left"><span className="drawer-label">TICKET DETAILS</span><span className="ticket-ref">{ticket.id}</span></div>
          <div className="drawer-top-actions">
            <button className="drawer-utility" type="button" onClick={copyTicketId} title="Copy ticket ID"><Copy size={14} /><span>Copy ID</span></button>
            <button className="drawer-utility" type="button" onClick={() => window.print()} title="Print ticket"><Printer size={14} /><span>Print</span></button>
            <button className="icon-button" onClick={onClose} aria-label="Close details"><X size={19} /></button>
          </div>
        </div>
        <div className="drawer-scroll">
          <div className="drawer-heading"><div className="drawer-category"><CategoryIcon category={ticket.category} />{ticket.category}</div><StatusPill status={ticket.status} /><h2 id="drawer-title">{ticket.title}</h2><p>{ticket.description}</p></div>
          {ticket.resolution_note && <section className="resolution-record" aria-label="Saved resolution note"><div><CheckCircle2 size={15} /><strong>Verified resolution</strong></div><p>{ticket.resolution_note}</p></section>}
          <div className="drawer-meta-grid"><div><span>REQUESTER</span><div className="drawer-requester"><Avatar email={ticket.requester_email} size="small" />{ticket.requester_email}</div></div><div><span>CREATED</span><strong>{formatDate(ticket.created_at)}</strong></div></div>
          <div className="drawer-actions">
            {canStart && <button className="btn btn-primary full-btn" disabled={busy} onClick={() => onTransition(ticket.id, { target_status: 'In Progress' })}>{busy ? <LoaderCircle className="spin" size={16} /> : <Activity size={16} />} Move to In Progress</button>}
            {canResolve && !showResolve && <button className="btn btn-success full-btn" onClick={() => setShowResolve(true)}><CheckCircle2 size={16} /> Resolve ticket</button>}
            {ticket.status === 'Resolved' && <div className="resolved-banner"><CheckCircle2 size={17} /><div><strong>This ticket is resolved</strong><span>The resolution is recorded in the ticket history.</span></div></div>}
            {showResolve && <div className="resolution-box"><label>Resolution note <span className="required">*</span><textarea rows="3" value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} placeholder="Describe what was fixed and how it was verified…" /></label><div className="resolution-help">A resolution note is required and saved with the status change.</div>{error && <div className="form-error">{error}</div>}<div className="resolution-actions"><button className="btn btn-ghost" onClick={() => { setShowResolve(false); setError(''); }}>Cancel</button><button className="btn btn-success" disabled={busy} onClick={submitResolve}>{busy ? 'Saving…' : 'Confirm resolution'}</button></div></div>}
          </div>
          <div className="history-section"><div className="section-heading"><div><span className="eyebrow">AUDIT TRAIL</span><h3>Ticket history</h3></div><span className="history-count">{ticket.history?.length || 0} events</span></div>
            <div className="timeline">
              {(ticket.history || []).map((event, index) => (
                <div className="timeline-item" key={`${event.id}-${index}`}>
                  <span className={`timeline-icon ${event.to_status === 'Resolved' ? 'done' : event.to_status === 'In Progress' ? 'working' : ''}`}>{event.to_status === 'Resolved' ? <Check size={13} /> : event.to_status === 'In Progress' ? <Activity size={13} /> : <Plus size={13} />}</span>
                  <div className="timeline-content"><div className="timeline-title">{event.event_type === 'Ticket created' ? 'Ticket created' : `Status changed to ${event.to_status}`}</div><p>{event.note || 'No additional note.'}</p><div className="timeline-byline">{event.actor} <span>·</span> {formatDate(event.occurred_at)}</div></div>
                </div>
              ))}
              {(!ticket.history || ticket.history.length === 0) && <div className="muted-empty">No history recorded yet.</div>}
            </div>
          </div>
        </div>
        <div className="drawer-footer"><span><ShieldCheck size={14} /> History stored in {historySource}</span><span>CampusCare</span></div>
      </aside>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState('overview');
  const [tickets, setTickets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [health, setHealth] = useState(null);
  const [apiError, setApiError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [transitionBusy, setTransitionBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState('newest');
  const [currentTicketPage, setCurrentTicketPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [now, setNow] = useState(() => new Date());
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const searchInputRef = useRef(null);

  // A live clock and all greeting/date formatting use Indian Standard Time,
  // regardless of the operating system's configured time zone.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const indiaHour = Number(new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23',
  }).format(now));
  const greeting = indiaHour >= 5 && indiaHour < 12
    ? 'Good morning'
    : indiaHour >= 12 && indiaHour < 17
      ? 'Good afternoon'
      : indiaHour >= 17
        ? 'Good evening'
        : 'Welcome back';
  const indiaTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  }).format(now);
  const indiaDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
  }).format(now);
  const lastSyncedLabel = lastSyncedAt
    ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true }).format(lastSyncedAt)
    : 'Waiting for API';

  useEffect(() => {
    const debounceTimer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(debounceTimer);
  }, [search]);

  useEffect(() => {
    setCurrentTicketPage(1);
  }, [statusFilter, categoryFilter, debouncedSearch, sortOrder, pageSize]);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      // Load panels independently so one endpoint failure does not hide other
      // data that is still available from the API.
      const results = await Promise.allSettled([
        api.tickets({ status: statusFilter, category: categoryFilter, search: debouncedSearch }),
        api.summary(),
        api.health(),
      ]);
      const labels = ['Ticket list', 'Dashboard summary', 'API health'];
      const failures = [];

      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          failures.push(`${labels[index]}: ${result.reason?.message || 'request failed'}`);
        }
      });

      const [ticketResult, summaryResult, healthResult] = results;
      if (ticketResult.status === 'fulfilled') setTickets(ticketResult.value.items || []);
      if (summaryResult.status === 'fulfilled') setSummary(summaryResult.value);
      if (healthResult.status === 'fulfilled') setHealth(healthResult.value);
      else setHealth(null);

      setApiError(failures.join(' · '));
      if (failures.length === 0) setLastSyncedAt(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, categoryFilter, debouncedSearch]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) loadData(true);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [loadData]);
  useEffect(() => {
    const onShortcut = (event) => {
      const target = event.target;
      const typing = target instanceof HTMLElement && (
        target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      );
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'n' && !typing) {
        event.preventDefault();
        setCreateOpen(true);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const allTickets = useMemo(() => [...tickets].sort((a, b) => {
    const aTime = new Date(a.created_at).getTime() || 0;
    const bTime = new Date(b.created_at).getTime() || 0;
    return sortOrder === 'oldest' ? aTime - bTime : bTime - aTime;
  }), [tickets, sortOrder]);
  const totalTicketPages = Math.max(1, Math.ceil(allTickets.length / pageSize));
  const visibleTickets = useMemo(() => {
    const start = (currentTicketPage - 1) * pageSize;
    return allTickets.slice(start, start + pageSize);
  }, [allTickets, currentTicketPage, pageSize]);
  const visibleStart = allTickets.length ? (currentTicketPage - 1) * pageSize + 1 : 0;
  const visibleEnd = Math.min(currentTicketPage * pageSize, allTickets.length);
  const recentEvents = useMemo(() => (summary?.recent_activity || []), [summary]);

  useEffect(() => {
    if (currentTicketPage > totalTicketPages) setCurrentTicketPage(totalTicketPages);
  }, [currentTicketPage, totalTicketPages]);

  const exportTicketsCsv = () => {
    if (!allTickets.length) {
      setToast('There are no tickets to export.');
      return;
    }
    const columns = ['Ticket ID', 'Title', 'Description', 'Category', 'Requester Email', 'Status', 'Created At', 'Updated At', 'Resolution Note'];
    const csvCell = (value) => {
      const raw = String(value ?? '');
      // Spreadsheet cells beginning with formula characters are prefixed to prevent CSV injection.
      const safe = /^[\s]*[=+@\-]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = allTickets.map((ticket) => [
      ticket.id, ticket.title, ticket.description, ticket.category, ticket.requester_email,
      ticket.status, ticket.created_at, ticket.updated_at, ticket.resolution_note,
    ]);
    const csv = [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const exportDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    link.download = `campuscare-tickets-${exportDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast(`${allTickets.length} ticket${allTickets.length === 1 ? '' : 's'} exported to CSV.`);
  };

  const handleCreate = async (data) => {
    setCreateBusy(true);
    try {
      const created = await api.create(data);
      setCreateOpen(false);
      setStatusFilter('All'); setCategoryFilter('All'); setSearch(''); setPage('tickets');
      const [ticketData, summaryData, healthData] = await Promise.all([api.tickets({}), api.summary(), api.health()]);
      setTickets(ticketData.items || []); setSummary(summaryData); setHealth(healthData);
      setApiError(''); setLastSyncedAt(new Date());
      setSelectedTicket(await api.ticket(created.id).catch(() => created));
      setToast(`Ticket ${created.id} created successfully.`);
    } finally { setCreateBusy(false); }
  };
  const handleTransition = async (ticketId, payload) => {
    setTransitionBusy(true);
    try {
      const updated = await api.transition(ticketId, payload);
      setSelectedTicket(updated);
      await loadData(true);
      setToast(`${ticketId} moved to ${updated.status}.`);
    } catch (error) {
      setToast(error.message || 'Status update failed.');
      throw error;
    } finally { setTransitionBusy(false); }
  };
  const openTicket = async (ticket) => {
    setSelectedTicket(ticket);
    try { setSelectedTicket(await api.ticket(ticket.id)); }
    catch { /* The list result remains available if detail loading fails. */ }
  };

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} mobileOpen={mobileOpen} closeMobile={() => setMobileOpen(false)} onHelp={() => setToast('Open the Helpdesk guide or API reference under Resources for support and setup guidance.')} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button menu-trigger" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button><div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>{page === 'overview' ? 'Overview' : 'All tickets'}</strong></div></div>
          <div className="topbar-right"><div className="global-search"><Search size={16} /><input ref={searchInputRef} aria-label="Search tickets" value={search} onChange={(e) => { setSearch(e.target.value); setPage('tickets'); }} placeholder="Search tickets…" />{search && <button className="search-clear" type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={13} /></button>}<kbd>Ctrl K</kbd></div><div className="topbar-clock" title="Live time in Asia/Kolkata"><span className="clock-live-dot" /><div><strong>{indiaTime} IST</strong><small>{indiaDate}</small></div></div><span className={`connection-indicator ${health?.mode === 'frappe' && health?.status === 'connected' ? 'connected' : 'preview'}`} title={health?.mode === 'frappe' ? health.status : 'Local preview mode'}><span />{health?.mode === 'frappe' ? (health.status === 'connected' ? 'Frappe connected' : 'Frappe offline') : 'Preview mode'}</span><button className="icon-button notification-btn" aria-label="Notifications (not configured)" title="Notifications are outside this assignment scope" onClick={() => setToast('Notifications are not configured in this assignment demo.') }><Bell size={18} /></button><div className="topbar-avatar">SC</div></div>
        </header>

        <div className="content-area">
          {!loading && apiError && <section className="connection-warning" role="alert"><div><strong>Some CampusCare data could not be refreshed</strong><span>{apiError}. Check that FastAPI is running on port 8002, then retry. Previously loaded tickets are kept on screen until fresh data is available.</span></div><button className="btn btn-secondary" onClick={() => loadData(true)} disabled={refreshing}>{refreshing ? <LoaderCircle size={14} className="spin" /> : <RefreshCw size={14} />} Retry connection</button></section>}
          {health?.mode === 'frappe' && health?.status !== 'connected' && <section className="connection-warning" role="status"><div><strong>Frappe Helpdesk is currently unavailable</strong><span>The API is configured for Frappe mode, but the Helpdesk site did not respond. Check the site URL and API credentials.</span></div><button className="btn btn-secondary" onClick={() => loadData(true)} disabled={refreshing}><RefreshCw size={14} /> Retry connection</button></section>}
          {page === 'overview' ? (
            <>
              <section className="welcome-row"><div><div className="eyebrow welcome-eyebrow"><span className="eyebrow-line" /> CAMPUS IT OPERATIONS</div><h1>{greeting}, <span>team.</span></h1><p>Here's what's happening across your support desk today.</p><div className="welcome-meta"><span><span className="clock-live-dot" /> Live India time · {indiaTime}</span><span>Last synced: {lastSyncedLabel}</span></div></div><div className="welcome-actions"><button className="btn btn-secondary" onClick={() => loadData(true)} disabled={refreshing}>{refreshing ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />} Refresh</button><button className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={17} /> New ticket</button></div></section>
              <section className="hero-panel"><div className="hero-copy"><div className="hero-tag"><Sparkles size={13} /> SUPPORT, SIMPLIFIED</div><h2>Every issue deserves<br /><em>a clear path forward.</em></h2><p>Capture requests, keep every update visible, and close the loop with a verified resolution.</p><button className="hero-link" onClick={() => setPage('tickets')}>Explore ticket queue <ArrowUpRight size={15} /></button></div><div className="hero-art" aria-hidden="true"><div className="orb orb-one" /><div className="orb orb-two" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="hero-center"><LifeBuoy size={43} strokeWidth={1.5} /></div><div className="floating-note note-one"><span className="note-dot teal" /><span>Ticket triaged</span><CheckCircle2 size={14} /></div><div className="floating-note note-two"><span className="note-dot purple" /><span>Resolution saved</span><Check size={14} /></div><div className="floating-note note-three"><Activity size={14} /><span>Workflow tracking</span></div></div><div className="hero-sparkle sparkle-a">✳</div><div className="hero-sparkle sparkle-b">✦</div></section>
              <section className="stats-grid">
                <StatCard label="TOTAL TICKETS" value={summary?.total ?? '—'} caption="Across all categories" icon={Ticket} tone="purple" />
                <StatCard label="OPEN QUEUE" value={summary?.open ?? '—'} caption="Awaiting investigation" icon={Clock3} tone="amber" />
                <StatCard label="IN PROGRESS" value={summary?.in_progress ?? '—'} caption="Being worked on" icon={Activity} tone="blue" />
                <StatCard label="RESOLVED" value={summary?.resolved ?? '—'} caption="Successfully closed" icon={CheckCircle2} tone="green" trendText={`${summary?.resolution_rate ?? 0}% resolution rate`} />
              </section>
              <section className="overview-grid">
                <article className="panel queue-panel"><div className="panel-heading"><div><div className="eyebrow">NEEDS ATTENTION</div><h3>Recent tickets</h3></div><button className="text-link" onClick={() => setPage('tickets')}>View all <ArrowUpRight size={14} /></button></div><TicketTable tickets={allTickets.slice(0, 5)} onSelect={openTicket} loading={loading} emptyText="There are no tickets in this view yet." /></article>
                <div className="overview-side"><article className="panel performance-panel"><div className="panel-heading"><div><div className="eyebrow">SERVICE SNAPSHOT</div><h3>Ticket distribution</h3></div><span className="panel-icon"><Activity size={16} /></span></div><div className="distribution-summary"><div className="donut-wrap"><div className="donut-chart" style={{ background: summary?.total ? `conic-gradient(#21b69f 0 ${(summary.open / summary.total) * 100}%, #8275df ${(summary.open / summary.total) * 100}% ${((summary.open + summary.in_progress) / summary.total) * 100}%, #e9b45d ${((summary.open + summary.in_progress) / summary.total) * 100}% 100%)` : '#edf0f5' }}><div><strong>{summary?.total ?? 0}</strong><span>tickets</span></div></div></div><div className="distribution-legend"><div><span className="legend-dot dot-open" />Open<strong>{summary?.open ?? 0}</strong></div><div><span className="legend-dot dot-progress" />In progress<strong>{summary?.in_progress ?? 0}</strong></div><div><span className="legend-dot dot-resolved" />Resolved<strong>{summary?.resolved ?? 0}</strong></div></div></div><div className="performance-foot"><span>Resolution rate</span><strong>{summary?.resolution_rate ?? 0}%</strong></div></article>
                  <article className="panel category-panel"><div className="panel-heading"><div><div className="eyebrow">ISSUE LANDSCAPE</div><h3>By category</h3></div><span className="panel-icon"><Filter size={16} /></span></div><CategoryBreakdown categories={summary?.categories} /></article>
                </div>
              </section>
              <section className="panel activity-panel"><div className="panel-heading"><div><div className="eyebrow">WHAT'S CHANGED</div><h3>Latest activity</h3></div><span className="live-label"><span /> ACTIVITY LOG</span></div><ActivityFeed events={recentEvents} /></section>
            </>
          ) : (
            <>
              <section className="welcome-row tickets-welcome"><div><div className="eyebrow welcome-eyebrow"><span className="eyebrow-line" /> SUPPORT WORKSPACE</div><h1>Ticket <span>queue.</span></h1><p>Track every request from first report to verified resolution.</p></div><div className="welcome-actions"><button className="btn btn-secondary" onClick={() => loadData(true)} disabled={refreshing}>{refreshing ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />} Refresh</button><button className="btn btn-primary" onClick={() => setCreateOpen(true)}><Plus size={17} /> New ticket</button></div></section>
              <section className="queue-summary-strip"><div><span className="mini-dot open-dot" /><strong>{summary?.open ?? 0}</strong><span>Open</span></div><div><span className="mini-dot progress-dot" /><strong>{summary?.in_progress ?? 0}</strong><span>In progress</span></div><div><span className="mini-dot resolved-dot" /><strong>{summary?.resolved ?? 0}</strong><span>Resolved</span></div><div className="queue-strip-note"><ShieldCheck size={16} /> Every transition is validated by the API.</div></section>
              <section className="panel all-tickets-panel"><div className="panel-heading queue-heading"><div><div className="eyebrow">TICKET MANAGEMENT</div><h3>All support requests <span className="count-badge">{tickets.length}</span></h3></div><div className="queue-tools"><label className="select-wrap"><Filter size={14} /><select aria-label="Filter by category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={13} /></label><label className="select-wrap sort-wrap"><select aria-label="Sort tickets" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select><ChevronDown size={13} /></label><button className="btn btn-ghost queue-export" type="button" onClick={exportTicketsCsv} disabled={!allTickets.length}><Download size={14} /> Export CSV</button></div></div><div className="filter-tabs">{STATUSES.map((status) => <button key={status} onClick={() => setStatusFilter(status)} className={statusFilter === status ? 'selected' : ''}>{status}<span>{status === 'All' ? summary?.total ?? 0 : status === 'Open' ? summary?.open ?? 0 : status === 'In Progress' ? summary?.in_progress ?? 0 : summary?.resolved ?? 0}</span></button>)}</div><TicketTable tickets={visibleTickets} onSelect={openTicket} loading={loading} emptyText="No matching requests. Adjust your filters or submit a new ticket." /><div className="table-footer">
                <span className="table-footer-info">Showing <strong>{visibleStart}–{visibleEnd}</strong> of <strong>{allTickets.length}</strong> tickets</span>
                <div className="pagination-controls" aria-label="Ticket pagination">
                  <label className="page-size-control"><span>Rows</span><select aria-label="Rows per page" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label>
                  <button type="button" className="pagination-button" onClick={() => setCurrentTicketPage((current) => Math.max(1, current - 1))} disabled={currentTicketPage <= 1} aria-label="Previous page"><ChevronLeft size={15} /></button>
                  <span className="page-indicator">Page <strong>{currentTicketPage}</strong> of <strong>{totalTicketPages}</strong></span>
                  <button type="button" className="pagination-button" onClick={() => setCurrentTicketPage((current) => Math.min(totalTicketPages, current + 1))} disabled={currentTicketPage >= totalTicketPages} aria-label="Next page"><ChevronRight size={15} /></button>
                </div>
                <span className="table-sync-note">{sortOrder === 'newest' ? 'Newest first' : 'Oldest first'} · Synced {lastSyncedLabel}</span>
              </div></section>
              <div className="workflow-note"><div className="workflow-note-icon"><Zap size={17} /></div><div><strong>{health?.mode === 'frappe' && health?.status === 'connected' ? 'One source of truth. Every step accounted for.' : 'Preview workspace is ready.'}</strong><span>{health?.mode === 'frappe' && health?.status === 'connected' ? 'Tickets and their audit events are written to Frappe Helpdesk through the Python API. The browser never calls Frappe directly.' : 'This preview uses local sample data. Set FRAPPE_MODE=frappe and connect your Helpdesk site to demonstrate persisted tickets and audit history.'}</span></div></div>
            </>
          )}
          <footer className="app-footer"><span>© 2026 CampusCare · Campus IT Service Desk</span><span><span className={`footer-status-dot ${health?.mode === 'frappe' ? (health.status === 'connected' ? 'connected' : 'offline') : 'preview'}`} />{health?.mode === 'frappe' ? (health.status === 'connected' ? 'Frappe connected' : 'Frappe unavailable') : health?.mode === 'demo' ? 'Preview workspace' : 'Checking services'}</span></footer>
        </div>
      </main>
      {createOpen && <CreateTicketModal onClose={() => setCreateOpen(false)} onCreate={handleCreate} busy={createBusy} />}
      {selectedTicket && <TicketDrawer key={selectedTicket.id} ticket={selectedTicket} onClose={() => setSelectedTicket(null)} onTransition={handleTransition} busy={transitionBusy} historySource={health?.mode === 'frappe' && health?.status === 'connected' ? 'Frappe Helpdesk' : 'the local preview store'} onNotify={setToast} />}
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button></div>}
    </div>
  );
}
