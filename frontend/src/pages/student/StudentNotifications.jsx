import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bell, CheckCheck, Check } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { notificationService } from '../../services';
import useAuth from '../../hooks/useAuth';
import { formatDateTime } from '../../utils/formatters';

const StudentNotifications = () => {
  const { setUnreadCount } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = async () => {
    try {
      const res = await notificationService.getAll();
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMarkRead = async (id) => {
    try {
      const res = await notificationService.markRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount(res.data?.unreadCount ?? 0);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadExists = notifications.some((n) => !n.isRead);

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Stay updated on application receipts, shortlists, acceptances, and platform announcements."
      actions={
        unreadExists && (
          <Button variant="secondary" size="sm" icon={CheckCheck} loading={markingAll} onClick={handleMarkAll}>
            Mark All as Read
          </Button>
        )
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : !notifications.length ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You’ll receive alerts here whenever your application status changes."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 transition-all sm:flex-row sm:items-center ${
                n.isRead
                  ? 'border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl'
                  : 'border-[#8B5CF6]/35 bg-[#8B5CF6]/10 shadow-soft'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    n.isRead ? 'bg-[rgba(148,163,184,0.12)] text-[#64748B]' : 'bg-brand-500 text-white'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#F8FAFC]">{n.title}</h3>
                    {!n.isRead && (
                      <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#94A3B8]">{n.message}</p>
                  <p className="mt-1.5 text-xs text-[#64748B]">{formatDateTime(n.createdAt)}</p>
                </div>
              </div>

              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n._id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl px-3 py-1.5 text-xs font-semibold text-[#E2E8F0] hover:border-[#22D3EE]/45 hover:text-[#A78BFA]"
                >
                  <Check className="h-3.5 w-3.5" /> Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentNotifications;
