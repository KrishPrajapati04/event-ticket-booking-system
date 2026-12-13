import { ChevronDown, Eye, Pencil, TicketPlus, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';

export default function ManageMenu({ event, open, onToggle, onClose, onAction }) {
  const trigger = useRef(null);
  const menu = useRef(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);

  useEffect(() => {
    if (open || !present) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setPresent(false), reduced ? 0 : 160);
    return () => clearTimeout(timer);
  }, [open, present]);

  useLayoutEffect(() => {
    if (!open) return;
    const rect = trigger.current.getBoundingClientRect();
    const height = menu.current.offsetHeight;
    setPosition({
      left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 200)),
      top: rect.bottom + 8 + height > window.innerHeight ? Math.max(8, rect.top - height - 8) : rect.bottom + 8
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('a')?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dismiss = e => {
      if (!menu.current?.contains(e.target) && !trigger.current?.contains(e.target)) onClose();
    };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); trigger.current?.focus(); }
    };
    const scroll = e => { if (!menu.current?.contains(e.target)) onClose(); };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', onClose);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', key); window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', onClose); };
  }, [open, onClose]);

  function choose(type) {
    trigger.current?.focus();
    onClose();
    onAction(type);
  }

  const item = 'flex w-full items-center gap-2 rounded px-3 py-2 text-left transition-colors duration-150 hover:bg-canvas';
  return <>
    <button ref={trigger} type="button" aria-expanded={open} aria-haspopup="true" onClick={onToggle} className="flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 font-semibold transition-colors duration-150 hover:bg-canvas">
      Manage <ChevronDown size={15} aria-hidden="true" className={`transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
    </button>
    {(open || present) && createPortal(<div ref={menu} inert={!open ? true : undefined} aria-hidden={!open ? 'true' : undefined} className={`admin-menu ${open ? 'admin-menu-open' : 'admin-menu-closing'} fixed z-50 w-48 rounded-lg border border-border bg-surface p-1 text-sm shadow-lg`} style={position}>
      <Link className={item} to={`/admin/events/${event.id}`} onClick={onClose}><Eye size={15} aria-hidden="true" />View details</Link>
      <Link className={item} to={`/admin/events/${event.id}/edit`} onClick={onClose}><Pencil size={15} aria-hidden="true" />Edit event</Link>
      <button type="button" className={item} onClick={() => choose('seats')}><TicketPlus size={15} aria-hidden="true" />Add seats</button>
      <button type="button" className={`${item} border-t border-border text-danger`} onClick={() => choose('delete')}><Trash2 size={15} aria-hidden="true" />Delete event</button>
    </div>, document.body)}
  </>;
}
