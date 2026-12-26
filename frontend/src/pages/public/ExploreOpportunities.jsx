import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { RefreshCw, ServerCrash } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import OpportunitySearch from '../../components/opportunities/OpportunitySearch';
import OpportunityFilters from '../../components/opportunities/OpportunityFilters';
import OpportunityGrid from '../../components/opportunities/OpportunityGrid';
import Pagination from '../../components/common/Pagination';
import { categoryService, opportunityService, savedService } from '../../services';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';

const DEFAULT_FILTERS = {
  search: '',
  category: 'All',
  mode: 'All',
  paymentType: 'All',
  sourceType: 'All',
  sourceName: 'All',
  location: '',
  skill: '',
  deadlineBefore: '',
  sort: 'newest',
  page: 1,
};

const ExploreOpportunities = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'All',
    mode: searchParams.get('mode') || 'All',
    paymentType: searchParams.get('paymentType') || 'All',
    sourceType: searchParams.get('sourceType') || 'All',
    sourceName: searchParams.get('sourceName') || 'All',
    location: searchParams.get('location') || '',
    skill: searchParams.get('skill') || '',
    deadlineBefore: searchParams.get('deadlineBefore') || '',
    sort: searchParams.get('sort') || 'newest',
    featured: searchParams.get('featured') || '',
    page: Number(searchParams.get('page')) || 1,
  });

  const [categories, setCategories] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [apiOffline, setApiOffline] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const debouncedSearch = useDebounce(filters.search, 350);
  const debouncedLocation = useDebounce(filters.location, 350);
  const debouncedSkill = useDebounce(filters.skill, 350);

  useEffect(() => {
    categoryService
      .getAll()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, []);

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setApiOffline(false);
    try {
      const params = {
        page: filters.page,
        limit: 9,
        sort: filters.sort,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.category && filters.category !== 'All') params.category = filters.category;
      if (filters.mode && filters.mode !== 'All') params.mode = filters.mode;
      if (filters.paymentType && filters.paymentType !== 'All') params.paymentType = filters.paymentType;
      if (filters.sourceType && filters.sourceType !== 'All') params.sourceType = filters.sourceType;
      if (filters.sourceName && filters.sourceName !== 'All') params.sourceName = filters.sourceName;
      if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
      if (debouncedSkill.trim()) params.skill = debouncedSkill.trim();
      if (filters.deadlineBefore) params.deadlineBefore = filters.deadlineBefore;
      if (filters.featured === 'true') params.featured = 'true';

      const res = await opportunityService.getAll(params);
      setOpportunities(res.data?.opportunities || []);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (err.isServerOffline) {
        setApiOffline(true);
      } else {
        toast.error(err.message || 'Failed to load opportunities.');
      }
    } finally {
      setLoading(false);
    }
  }, [
    filters.page,
    filters.sort,
    filters.category,
    filters.mode,
    filters.paymentType,
    filters.sourceType,
    filters.sourceName,
    filters.deadlineBefore,
    filters.featured,
    debouncedSearch,
    debouncedLocation,
    debouncedSkill,
  ]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    if (filters.category !== 'All') next.set('category', filters.category);
    if (filters.mode !== 'All') next.set('mode', filters.mode);
    if (filters.paymentType !== 'All') next.set('paymentType', filters.paymentType);
    if (filters.sourceType !== 'All') next.set('sourceType', filters.sourceType);
    if (filters.sourceName !== 'All') next.set('sourceName', filters.sourceName);
    if (filters.sort !== 'newest') next.set('sort', filters.sort);
    if (filters.page > 1) next.set('page', String(filters.page));
    setSearchParams(next, { replace: true });
  }, [
    debouncedSearch,
    filters.category,
    filters.mode,
    filters.paymentType,
    filters.sourceType,
    filters.sourceName,
    filters.sort,
    filters.page,
    setSearchParams,
  ]);

  const handleReset = () => {
    setFilters({ ...DEFAULT_FILTERS, featured: '' });
  };

  const handleToggleSave = async (opp) => {
    if (!user) {
      toast.info('Please log in as a student to save opportunities.');
      navigate('/login');
      return;
    }
    if (user.role !== 'student') {
      toast.error('Only student accounts can save opportunities.');
      return;
    }
    setSavingId(opp._id);
    try {
      if (opp.isSaved) {
        await savedService.remove(opp._id);
        toast.success('Removed from saved opportunities.');
      } else {
        await savedService.save(opp._id);
        toast.success('Opportunity saved!');
      }
      setOpportunities((prev) =>
        prev.map((item) => (item._id === opp._id ? { ...item, isSaved: !opp.isSaved } : item))
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#070812]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="inline-block rounded-full bg-[rgba(59,130,246,0.16)] px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#C4B5FD]">
            Opportunity Directory
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Explore Opportunities
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Discover verified internal recruiter listings and admin-reviewed external opportunities
            from official career feeds, APIs, and community submissions.
          </p>
        </div>

        {apiOffline && (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[rgba(139,92,246,0.32)] bg-[rgba(139,92,246,0.16)]/80 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ServerCrash className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5CF6]" />
              <p className="text-xs leading-relaxed text-[#E2E8F0]">
                <strong>Backend API is currently offline:</strong> Add your MongoDB Atlas{' '}
                <code className="rounded bg-[#0B1020]/70 backdrop-blur-xl px-1 py-0.5 font-mono text-[#8B5CF6]">MONGO_URI</code>{' '}
                to <code className="rounded bg-[#0B1020]/70 backdrop-blur-xl px-1 py-0.5 font-mono text-[#8B5CF6]">backend/.env</code>{' '}
                and start the backend server on port 5000 to query live listings.
              </p>
            </div>
            <button type="button" onClick={fetchOpportunities} className="btn-secondary shrink-0 py-1.5 text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        )}

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <OpportunitySearch
            value={filters.search}
            onChange={(val) => setFilters((prev) => ({ ...prev, search: val, page: 1 }))}
          />
          <div className="text-sm font-semibold text-[#94A3B8]">
            {loading ? 'Searching…' : `${pagination.total} result${pagination.total === 1 ? '' : 's'}`}
          </div>
        </div>

        <div className="mb-8">
          <OpportunityFilters
            categories={categories}
            filters={filters}
            onChange={setFilters}
            onReset={handleReset}
          />
        </div>

        <OpportunityGrid
          opportunities={opportunities}
          loading={loading}
          onToggleSave={handleToggleSave}
          savingId={savingId}
          onResetFilters={apiOffline ? fetchOpportunities : handleReset}
          emptyTitle={apiOffline ? 'Waiting for Backend Connection' : 'No opportunities found'}
          emptyDescription={
            apiOffline
              ? 'Start the Express backend connected to MongoDB Atlas and click below to retry.'
              : 'Try adjusting your search keywords or clearing active filters.'
          }
        />

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(p) => {
            setFilters((prev) => ({ ...prev, page: p }));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>

      <Footer />
    </div>
  );
};

export default ExploreOpportunities;
