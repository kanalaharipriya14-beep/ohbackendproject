import {
  Clock,
  Eye,
  Star,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ShieldCheck,
  AlertTriangle,
  FileEdit,
  Globe,
  Ban,
} from 'lucide-react';

const STATUS_STYLES = {
  Pending: { cls: 'bg-amber-500/15 text-amber-300 border-amber-400/35', icon: Clock },
  'Under Review': { cls: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/40', icon: Eye },
  Shortlisted: { cls: 'bg-[#8B5CF6]/20 text-[#C4B5FD] border-[#8B5CF6]/45', icon: Star },
  Accepted: { cls: 'bg-[#22D3EE]/15 text-[#67E8F9] border-[#22D3EE]/40', icon: CheckCircle2 },
  Rejected: { cls: 'bg-red-500/15 text-red-300 border-red-400/35', icon: XCircle },
  Withdrawn: { cls: 'bg-slate-500/15 text-slate-300 border-slate-400/25', icon: MinusCircle },
  Draft: { cls: 'bg-slate-500/15 text-slate-300 border-slate-400/25', icon: FileEdit },
  Published: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35', icon: Globe },
  Unpublished: { cls: 'bg-amber-500/15 text-amber-300 border-amber-400/35', icon: AlertTriangle },
  Closed: { cls: 'bg-slate-500/20 text-slate-300 border-slate-400/30', icon: MinusCircle },
  verified: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40', icon: ShieldCheck },
  approved: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40', icon: ShieldCheck },
  pending: { cls: 'bg-amber-500/15 text-amber-300 border-amber-400/35', icon: Clock },
  rejected: { cls: 'bg-red-500/15 text-red-300 border-red-400/35', icon: XCircle },
  suspended: { cls: 'bg-slate-500/20 text-red-300 border-red-400/30', icon: Ban },
  active: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35', icon: CheckCircle2 },
  Remote: { cls: 'bg-[#22D3EE]/15 text-[#67E8F9] border-[#22D3EE]/35', icon: null },
  Hybrid: { cls: 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/35', icon: null },
  Onsite: { cls: 'bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/35', icon: null },
};

const LABELS = {
  verified: 'Approved',
  approved: 'Approved',
  pending: 'Pending',
  rejected: 'Rejected',
  suspended: 'Suspended',
  active: 'Active',
};

const StatusBadge = ({ status, className = '' }) => {
  const cfg = STATUS_STYLES[status] || {
    cls: 'bg-white/10 text-[#CBD5E1] border-white/15',
    icon: null,
  };
  const Icon = cfg.icon;
  const label = LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap backdrop-blur-sm ${cfg.cls} ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {label}
    </span>
  );
};

export default StatusBadge;
