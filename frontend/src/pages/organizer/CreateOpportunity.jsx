import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Lock } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import OpportunityForm from '../../components/forms/OpportunityForm';
import { categoryService, opportunityService } from '../../services';
import useAuth from '../../hooks/useAuth';

const CreateOpportunity = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    categoryService
      .getAll()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => toast.error('Failed to load categories.'));
  }, []);

  const handleCreate = async (payload) => {
    setSubmitting(true);
    try {
      const res = await opportunityService.create(payload);
      toast.success(res.message || 'Opportunity saved!');
      navigate('/organizer/opportunities');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved =
    user?.role === 'admin' ||
    (user?.verificationStatus === 'verified' && user?.isVerified && user?.isActive !== false);

  if (!isApproved) {
    return (
      <DashboardLayout
        title="Create Opportunity"
        subtitle="Admin approval is required before creating or publishing opportunities."
        actions={
          <Link to="/organizer/dashboard" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        }
      >
        <div className="gradient-border-card mx-auto max-w-xl rounded-3xl p-8 text-center depth-shadow">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#F8FAFC]">
            Account Approval Required
          </h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Your organization must be approved by an administrator before you can create, save
            drafts, or publish opportunities on OpportunityHub.
          </p>
          <Link to="/organizer/dashboard" className="btn-primary mt-6">
            Check Verification Status
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Create Opportunity"
      subtitle="Publish a new internship, hackathon, workshop, competition, seminar, startup role, or scholarship."
      actions={
        <Link to="/organizer/opportunities" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to Listings
        </Link>
      }
    >
      <OpportunityForm
        categories={categories}
        defaultOrganization={user?.organizationName || ''}
        isAdmin={user?.role === 'admin'}
        onSubmit={handleCreate}
        loading={submitting}
        submitLabel="Publish Opportunity"
      />
    </DashboardLayout>
  );
};

export default CreateOpportunity;
