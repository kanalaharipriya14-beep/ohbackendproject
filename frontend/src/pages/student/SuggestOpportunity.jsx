import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Send,
  Link2,
  Calendar,
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { categoryService, submissionService } from '../../services';
import { formatDate, formatDeadlineLabel } from '../../utils/formatters';

const STATUS_STYLE = {
  'Pending Review': 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Approved: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Rejected: 'border-red-500/30 bg-red-500/15 text-red-300',
};

const SuggestOpportunity = () => {
  const [categories, setCategories] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    organization: '',
    category: '',
    officialURL: '',
    deadline: '',
    location: 'Online / India',
    mode: 'Remote',
    additionalInfo: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, subRes] = await Promise.all([
        categoryService.getAll(),
        submissionService.getMy(),
      ]);
      const cats = catRes.data?.categories || [];
      setCategories(cats);
      setSubmissions(subRes.data?.submissions || []);
      if (cats.length > 0 && !form.category) {
        setForm((prev) => ({ ...prev, category: cats[0]._id }));
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load suggestions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submissionService.create({
        ...form,
        deadline: form.deadline || undefined,
      });
      toast.success('Submitted for admin review! You will be notified once reviewed.');
      setForm((prev) => ({
        title: '',
        organization: '',
        category: prev.category || categories[0]?._id || '',
        officialURL: '',
        deadline: '',
        location: 'Online / India',
        mode: 'Remote',
        additionalInfo: '',
      }));
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to submit opportunity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Suggest an Opportunity"
      subtitle="Share genuine internships, hackathons, workshops, or scholarships you found on official websites. All suggestions go through admin review before publishing."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-6 backdrop-blur-xl lg:col-span-5"
        >
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Send className="h-4 w-4 text-[#22D3EE]" />
            <h2 className="text-base font-bold text-[#F8FAFC]">Submit Official Listing</h2>
          </div>

          <div>
            <label htmlFor="sub-title" className="label-text">
              Opportunity Title *
            </label>
            <input
              id="sub-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Google STEP Internship 2027"
              className="input-field"
              maxLength={180}
            />
          </div>

          <div>
            <label htmlFor="sub-org" className="label-text">
              Organization *
            </label>
            <input
              id="sub-org"
              required
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              placeholder="e.g. Google India"
              className="input-field"
              maxLength={140}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-cat" className="label-text">
                Category *
              </label>
              <select
                id="sub-cat"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sub-mode" className="label-text">
                Work Mode
              </label>
              <select
                id="sub-mode"
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
                className="input-field"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sub-url" className="label-text">
              Official Application / Source URL *
            </label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="sub-url"
                type="url"
                required
                value={form.officialURL}
                onChange={(e) => setForm({ ...form, officialURL: e.target.value })}
                placeholder="https://careers.company.com/opportunity"
                className="input-field pl-9"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-deadline" className="label-text">
                Deadline (optional)
              </label>
              <input
                id="sub-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="sub-loc" className="label-text">
                Location
              </label>
              <input
                id="sub-loc"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Bengaluru / Remote"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sub-info" className="label-text">
              Additional Information
            </label>
            <textarea
              id="sub-info"
              rows={3}
              value={form.additionalInfo}
              onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
              placeholder="Eligibility, stipend/prize, or helpful context for reviewers..."
              className="input-field resize-y"
              maxLength={2000}
            />
          </div>

          <p className="rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 p-3 text-[11px] leading-relaxed text-[#CBD5E1]">
            Workflow: <strong>Student Submission → Admin Review → Approval → Publication</strong>.
            Duplicate URLs and spam are blocked automatically.
          </p>

          <Button type="submit" loading={submitting} icon={Send} className="w-full py-2.5">
            Submit for Review
          </Button>
        </form>

        {/* Submission history */}
        <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/75 p-6 backdrop-blur-xl lg:col-span-7">
          <h2 className="mb-4 text-base font-bold text-[#F8FAFC]">Your Submitted Suggestions</h2>
          {loading ? (
            <LoadingSpinner label="Loading your submissions..." />
          ) : submissions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 py-14 text-center text-sm text-[#94A3B8]">
              You haven’t suggested any opportunities yet. Share your first official find!
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub._id}
                  className="rounded-xl border border-white/10 bg-[#070812]/60 p-4 transition-colors hover:border-[#8B5CF6]/35"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#F8FAFC]">{sub.title}</h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#94A3B8]">
                        <Building2 className="h-3.5 w-3.5" /> {sub.organization} ·{' '}
                        {sub.category?.name || 'Opportunity'}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_STYLE[sub.status] || STATUS_STYLE['Pending Review']
                      }`}
                    >
                      {sub.status === 'Approved' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : sub.status === 'Rejected' ? (
                        <XCircle className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {sub.status}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {sub.deadline ? formatDate(sub.deadline) : formatDeadlineLabel(null)}
                    </span>
                    <a
                      href={sub.officialURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#22D3EE] hover:underline"
                    >
                      Official Link <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-[#64748B]">Submitted {formatDate(sub.createdAt)}</span>
                  </div>
                  {sub.adminNote && (
                    <p className="mt-2 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-[#CBD5E1]">
                      <strong>Admin Note:</strong> {sub.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SuggestOpportunity;
