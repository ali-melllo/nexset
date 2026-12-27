'use client';
import T from "@/components/T";

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Bell, ArrowUpRight, X } from 'lucide-react';
import Link from 'next/link';
import { rpc, useLive } from '@/lib/games';
import { supabase } from '@/lib/supabase';
import { useT } from '@/lib/useT';
import { motion, AnimatePresence, type Transition } from 'motion/react';

interface N { id: string; title: string; body: string; url: string; read: boolean; created_at: string }

const springy: Transition = { type: 'spring', stiffness: 420, damping: 24, mass: 0.9 };
const panelSpring: Transition = { type: 'spring', stiffness: 380, damping: 28, mass: 0.9 };
const cardSpring: Transition = { type: 'spring', stiffness: 320, damping: 24 };

const getCardVariants = (i: number) => ({
  collapsed: {
    marginTop: i === 0 ? 0 : -44,
    scaleX: 1 - i * 0.05,
  },
  expanded: {
    marginTop: i === 0 ? 0 : 4,
    scaleX: 1,
    transition: { ...cardSpring, delay: 0.08 + i * 0.06 },
  },
});

const textSwitchTransition: Transition = {
  duration: 0.22,
  ease: 'easeInOut',
};

const notificationTextVariants = {
  collapsed: { opacity: 1, y: 0, pointerEvents: 'auto' as const },
  expanded: { opacity: 0, y: -16, pointerEvents: 'none' as const },
};

const viewAllTextVariants = {
  collapsed: { opacity: 0, y: 16, pointerEvents: 'none' as const },
  expanded: { opacity: 1, y: 0, pointerEvents: 'auto' as const },
};

function NotificationList() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [notifications, setItems] = React.useState<N[]>([]);
  const [msg, setMsg] = React.useState('');
  const t = useT();
  const load = React.useCallback(async () => {
    const r = await supabase?.from('notifications').select('*').order('created_at', { ascending: false }).limit(20);
    setItems((r?.data ?? []) as N[]);
  }, []);
  React.useEffect(() => { void load(); }, [load]);
  useLive([{ table: 'notifications' }], () => void load(), 'notifications');
  React.useEffect(() => { if (isOpen) void load(); }, [isOpen, load]);
  const unread = notifications.filter((n) => !n.read).length;
  const read = async (id: string) => { setIsOpen(false); await supabase?.from('notifications').update({ read: true }).eq('id', id); await load(); };
  const readAll = async () => { await supabase?.from('notifications').update({ read: true }).eq('read', false); await load(); };
  const dismiss = async (id: string) => { await supabase?.from('notifications').delete().eq('id', id); await load(); };
  const join = async (n: N) => {
    const { error } = await rpc('join_game', { p_game: n.url.split('/').pop() });
    setMsg(error ?? t('You joined the game.'));
    if (!error) await supabase?.from('notifications').update({ read: true }).eq('id', n.id);
    await load();
  };

  // Ensure portals only render on the client (avoids SSR mismatch)
  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  return (
    <>
      {/* Bell trigger — stays inline where the component is placed */}
      <AnimatePresence initial={false}>
        {!isOpen && (
          <motion.button
            key="bell"
            type="button"
            aria-label="Open notifications"
            aria-haspopup="dialog"
            className="relative z-50 size-10 rounded-full bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl flex items-center justify-center cursor-pointer"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={springy}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsOpen(true)}
          >
            <motion.span
              className="flex"
              animate={{ rotate: [0, -14, 12, -8, 6, 0] }}
              transition={{ duration: 0.7, ease: 'easeInOut' }}
            >
              <Bell className="size-5" />
            </motion.span>

            {unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center shadow">
              {unread}
            </span>}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Overlay + panel rendered into document.body so `fixed` is always viewport-relative */}
      {mounted &&
        createPortal(
          <>
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  key="overlay"
                  aria-hidden="true"
                  className="fixed inset-0 z-60 bg-black/30 backdrop-blur-md cursor-pointer"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setIsOpen(false)}
                />
              )}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="panel"
                  role="dialog"
                  aria-label="Notifications"
                  className="fixed top-16 right-6 z-70 w-88 max-w-[calc(100vw-2rem)] origin-bottom-right bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl p-3 rounded-3xl"
                  initial={{ opacity: 0, scale: 0.85, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 12 }}
                  transition={panelSpring}
                >
                  {/* Close button — sibling of the scroll area, so it isn't clipped */}
                  <motion.button
                    type="button"
                    aria-label="Close notifications"
                    className="absolute -top-3 -right-3 size-7 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 flex items-center justify-center shadow-lg cursor-pointer"
                    initial={{ opacity: 0, scale: 0.6, rotate: -90 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.6, rotate: 90 }}
                    transition={{ ...springy, delay: 0.08 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(false)}
                  >
                    <X className="size-4" />
                  </motion.button>

                  {/* Scrollable content */}
                  <motion.div
                    className="max-h-[min(28rem,calc(100vh-3rem))] overflow-y-auto space-y-3 pr-1"
                    initial="collapsed"
                    animate="expanded"
                  >
                    {unread > 0 && <button type="button" onClick={() => void readAll()} className="text-xs font-semibold underline">{t('Mark all as read')}</button>}
                    {msg && <p role="status" className="text-xs"><T>{msg}</T></p>}
                    {notifications.length === 0 && <p className="p-3 text-sm">{t('No notifications yet.')}</p>}
                    <div>
                      {notifications.map((notification, i) => (
                        <motion.div
                          key={notification.id}
                          className="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2 shadow-sm hover:shadow-lg transition-shadow duration-200 relative"
                          variants={getCardVariants(i)}
                          style={{ zIndex: notifications.length - i }}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <h1 className="text-sm font-medium">{t(notification.title)}</h1>
                            {!notification.read && <span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-rose-500" />}
                          </div>
                          <div className="text-xs text-neutral-500 font-medium">
                            <span>{new Date(notification.created_at).toLocaleDateString()}</span>
                            &nbsp;•&nbsp;
                            <span>{t(notification.body)}</span>
                          </div>
                          <div className="mt-2 flex items-center gap-2 text-xs font-semibold">
                            <Link href={notification.url} onClick={() => void read(notification.id)} className="flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-white">{t('View game')}<ArrowUpRight className="size-3" /></Link>
                            {notification.title === 'Court invite' && !notification.read && <button type="button" onClick={() => void join(notification)} className="rounded-lg border border-line px-3 py-1.5">{t('Join')}</button>}
                            <button type="button" onClick={() => void dismiss(notification.id)} className="ms-auto px-2 py-1.5 text-neutral-500">{t('Dismiss')}</button>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                   
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body
        )}
    </>
  );
}

export { NotificationList };