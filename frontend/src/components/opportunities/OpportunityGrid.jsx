import OpportunityCard from './OpportunityCard';
import SkeletonLoader from '../common/SkeletonLoader';
import EmptyState from '../common/EmptyState';
import { SearchX } from 'lucide-react';

const OpportunityGrid = ({
  opportunities = [],
  loading = false,
  onToggleSave,
  savingId,
  onResetFilters,
  emptyTitle = 'No opportunities found',
  emptyDescription = 'Try adjusting your search keywords or clearing active filters.',
}) => {
  if (loading) {
    return <SkeletonLoader count={6} type="card" />;
  }

  if (!opportunities.length) {
    return (
      <EmptyState
        icon={SearchX}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={onResetFilters ? 'Reset Filters' : undefined}
        onAction={onResetFilters}
      />
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {opportunities.map((opp, idx) => (
        <OpportunityCard
          key={opp._id}
          opportunity={opp}
          onToggleSave={onToggleSave}
          savingId={savingId}
          index={idx}
        />
      ))}
    </div>
  );
};

export default OpportunityGrid;
