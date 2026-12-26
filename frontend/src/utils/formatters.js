export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatFileSize = (bytes) => {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const getDaysRemaining = (deadline) => {
  if (!deadline) return null;
  const now = new Date();
  const target = new Date(deadline);
  const diffMs = target - now;
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return diffDays;
};

export const formatDeadlineLabel = (deadline) => {
  const days = getDaysRemaining(deadline);
  if (days === null) return 'Deadline not specified';
  if (days < 0) return 'Closed';
  if (days === 0) return 'Closes today';
  if (days === 1) return '1 day left';
  if (days <= 7) return `${days} days left`;
  return formatDate(deadline);
};

export const formatReward = (opp) => {
  if (!opp) return '—';
  if (opp.stipend) return opp.stipend;
  if (opp.prize) return opp.prize;
  return opp.paymentType === 'Paid' ? 'Paid' : 'Unpaid / Certificate';
};

export const getDashboardPathByRole = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'organizer') return '/organizer/dashboard';
  return '/student/dashboard';
};

export const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && path.startsWith('/api')) {
    return `${apiUrl.replace(/\/api\/?$/, '')}${path}`;
  }
  return path;
};
