import { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Bell, Calendar, Wallet, Sparkles, CheckCheck, Trash2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { fetchNotifications, markRead, markAllRead } from '../../store/slices/notificationSlice';
import { notificationAPI } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { cn, formatDate } from '../../utils';

const typeIcons = {
  TRIP_REMINDER: Calendar,
  BUDGET_ALERT: Wallet,
  ITINERARY_UPDATE: Sparkles,
  GENERAL: Bell,
};

export default function NotificationsPage() {
  const dispatch = useAppDispatch();
  const { items: notifications, unreadCount } = useAppSelector(state => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleDelete = async (id: string) => {
    await notificationAPI.delete(id);
    dispatch(fetchNotifications());
  };

  return (
    <div className="page-container py-10 max-w-3xl">
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on upcoming trips, itinerary changes and budget alerts."
        action={
          unreadCount > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => dispatch(markAllRead())}
              leftIcon={<CheckCheck className="w-4 h-4" />}
            >
              Mark all as read
            </Button>
          ) : undefined
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-8 h-8" />}
          title="All caught up!"
          description="You have no notifications right now. Reminders for upcoming trips and budget alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif, idx) => {
            const Icon = typeIcons[notif.type] || Bell;
            return (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                onClick={() => !notif.isRead && dispatch(markRead(notif.id))}
                className={cn(
                  'card p-5 flex items-start gap-4 cursor-pointer transition-all',
                  !notif.isRead && 'border-l-4 border-l-blue-primary bg-sky/15'
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                    notif.isRead ? 'bg-gray-100 text-text-secondary' : 'bg-sky text-blue-primary'
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading font-bold text-sm text-navy">{notif.title}</h3>
                    {!notif.isRead && <span className="w-2 h-2 rounded-full bg-blue-primary" />}
                  </div>
                  <p className="font-body text-sm text-text-secondary mt-1">{notif.message}</p>
                  <p className="text-[11px] font-body text-text-secondary mt-2">
                    {formatDate(notif.createdAt, 'MMM dd, yyyy • HH:mm')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    handleDelete(notif.id);
                  }}
                  title="Delete notification"
                  className="p-2 rounded-lg text-text-secondary hover:bg-red-50 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
