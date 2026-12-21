'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Bell, RotateCcw, ArrowUpRight, X } from 'lucide-react';
import { motion, AnimatePresence, type Transition } from 'motion/react';

const notifications = [
  {
    id: 1,
    title: 'Match Point Won!',
    subtitle: 'Spike sealed the set 25–23',
    time: 'just now',
    count: 2,
  },
  {
    id: 2,
    title: 'Practice Schedule Updated',
    subtitle: 'Tuesday · 6:00 PM · Court 3',
    time: '1m 11s',
  },
  {
    id: 3,
    title: 'Roster Change',
    subtitle: '2 new players joined the squad',
    time: '5m',
  },
];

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

            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center shadow">
              {notifications.length}
            </span>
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
                    <div>
                      {notifications.map((notification, i) => (
                        <motion.div
                          key={notification.id}
                          className="bg-neutral-100 dark:bg-neutral-800 rounded-xl px-4 py-2 shadow-sm hover:shadow-lg transition-shadow duration-200 relative"
                          variants={getCardVariants(i)}
                          style={{ zIndex: notifications.length - i }}
                        >
                          <div className="flex justify-between items-center">
                            <h1 className="text-sm font-medium">{notification.title}</h1>
                            {notification.count && (
                              <div className="flex items-center text-xs gap-0.5 font-medium text-neutral-500 dark:text-neutral-300">
                                <RotateCcw className="size-3" />
                                <span>{notification.count}</span>
                              </div>
                            )}
                          </div>
                          <div className="text-xs text-neutral-500 font-medium">
                            <span>{notification.time}</span>
                            &nbsp;•&nbsp;
                            <span>{notification.subtitle}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="size-5 rounded-full bg-neutral-400 text-white text-xs flex items-center justify-center font-medium">
                        {notifications.length}
                      </div>
                      <span className="grid">
                        <motion.span
                          className="text-sm font-medium text-neutral-600 dark:text-neutral-300 row-start-1 col-start-1"
                          variants={notificationTextVariants}
                          transition={textSwitchTransition}
                        >
                          Notifications
                        </motion.span>
                        <motion.span
                          className="text-sm font-medium text-neutral-600 dark:text-neutral-300 flex items-center gap-1 cursor-pointer select-none row-start-1 col-start-1"
                          variants={viewAllTextVariants}
                          transition={textSwitchTransition}
                        >
                          View all <ArrowUpRight className="size-4" />
                        </motion.span>
                      </span>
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