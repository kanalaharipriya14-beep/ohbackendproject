import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  Bookmark,
  BookmarkCheck,
  BadgeCheck,
  ArrowUpRight,
  ExternalLink,
  Sparkles,
  Award,
  Globe2,
  Target,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import TiltCard3D from '../three/TiltCard3D';
import { formatDeadlineLabel, formatReward, getDaysRemaining } from '../../utils/formatters';

const OpportunityCard = ({ opportunity, onToggleSave, savingId, index = 0 }) => {
  const category = opportunity.category;
  const accent = category?.color || '#8B5CF6';
  const daysLeft = getDaysRemaining(opportunity.deadline);
  const isUrgent = daysLeft !== null && daysLeft >= 0 && daysLeft <= 5;
  const isExternal = opportunity.sourceType === 'external';
  const isVerifiedOrg = !isExternal && opportunity.createdBy?.isVerified;
  const matchScore = opportunity.recommendation?.matchScore;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.04, 0.25) }}
      className="h-full"
    >
      <TiltCard3D intensity={7} depth={12}>
        <div className="gradient-border-card group relative flex h-full flex-col rounded-2xl p-5 shadow-soft transition-shadow duration-300 hover:shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: `${accent}1A`, color: accent }}
              >
                {category?.name || 'Opportunity'}
              </span>
              {isExternal ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                  <Globe2 className="h-3 w-3" />
                  {opportunity.sourceName || 'External'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  OpportunityHub Recruiter
                </span>
              )}
              {opportunity.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(34,211,238,0.28)] bg-[rgba(59,130,246,0.16)] px-2 py-0.5 text-[11px] font-semibold text-[#C4B5FD]">
                  <Sparkles className="h-3 w-3" />
                  Featured
                </span>
              )}
              {opportunity.isDemo && (
                <span className="inline-flex items-center rounded-full bg-[rgba(148,163,184,0.12)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                  Demo
                </span>
              )}
            </div>

            {onToggleSave && (
              <button
                type="button"
                disabled={savingId === opportunity._id}
                onClick={() => onToggleSave(opportunity)}
                aria-label={opportunity.isSaved ? 'Remove from saved' : 'Save opportunity'}
                className={`rounded-lg p-1.5 transition-all ${
                  opportunity.isSaved
                    ? 'bg-[rgba(59,130,246,0.16)] text-[#C4B5FD] hover:bg-[rgba(34,211,238,0.28)]'
                    : 'text-[#64748B] hover:bg-[rgba(59,130,246,0.16)]/60 hover:text-[#8B5CF6]'
                }`}
              >
                {opportunity.isSaved ? (
                  <BookmarkCheck className="h-[18px] w-[18px]" />
                ) : (
                  <Bookmark className="h-[18px] w-[18px]" />
                )}
              </button>
            )}
          </div>

          <Link to={`/opportunities/${opportunity._id}`} className="mt-3.5 block">
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-[#F8FAFC] transition-colors group-hover:text-[#8B5CF6]">
              {opportunity.title}
            </h3>
          </Link>

          <div className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-[#94A3B8]">
            <span className="truncate">{opportunity.organization}</span>
            {isVerifiedOrg && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" title="Verified Organizer" />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[rgba(148,163,184,0.12)] bg-[#0B1020] px-2.5 py-1">
              <MapPin className="h-3.5 w-3.5 text-[#8B5CF6]" />
              {opportunity.location}
            </span>
            <StatusBadge status={opportunity.mode} />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Award className="h-3.5 w-3.5 text-emerald-600" />
              <span className="truncate">{formatReward(opportunity)}</span>
            </div>
            {typeof matchScore === 'number' && matchScore > 0 && (
              <span
                title={(opportunity.recommendation?.matchReasons || []).join(' • ')}
                className="inline-flex items-center gap-1 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]"
              >
                <Target className="h-3 w-3" />
                {matchScore}% match
              </span>
            )}
          </div>

          {opportunity.requiredSkills?.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {opportunity.requiredSkills.slice(0, 3).map((skill) => (
                <span
                  key={skill}
                  className="rounded-md bg-[#0B1020] border border-[rgba(59,130,246,0.16)] px-2 py-0.5 text-[11px] font-medium text-[#A78BFA]"
                >
                  {skill}
                </span>
              ))}
              {opportunity.requiredSkills.length > 3 && (
                <span className="rounded-md bg-[rgba(148,163,184,0.12)] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                  +{opportunity.requiredSkills.length - 3}
                </span>
              )}
            </div>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-[rgba(148,163,184,0.12)] pt-4">
            <div
              className={`flex items-center gap-1.5 text-xs font-medium ${
                isUrgent ? 'text-red-400' : 'text-[#94A3B8]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {formatDeadlineLabel(opportunity.deadline)}
            </div>

            <Link
              to={`/opportunities/${opportunity._id}`}
              className="inline-flex items-center gap-1 rounded-lg bg-[rgba(139,92,246,0.16)] px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] transition-all hover:bg-[#8B5CF6] hover:text-white"
            >
              {isExternal ? (
                opportunity.externalApplicationStatus ? opportunity.externalApplicationStatus : 'View & Apply'
              ) : opportunity.hasApplied ? (
                'Applied'
              ) : (
                'View Details'
              )}
              {isExternal ? (
                <ExternalLink className="h-3.5 w-3.5" />
              ) : (
                <ArrowUpRight className="h-3.5 w-3.5" />
              )}
            </Link>
          </div>
        </div>
      </TiltCard3D>
    </motion.article>
  );
};

export default OpportunityCard;
