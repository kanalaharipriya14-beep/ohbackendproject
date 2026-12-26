import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import OpportunityForm from '../../components/forms/OpportunityForm';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { categoryService, opportunityService } from '../../services';
import useAuth from '../../hooks/useAuth';

const EditOpportunity = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([categoryService.getAll(), opportunityService.getById(id)])
      .then(([catRes, oppRes]) => {
        setCategories(catRes.data?.categories || []);
        setOpportunity(oppRes.data?.opportunity || null);
      })
      .catch((err) => {
        toast.error(err.message);
        navigate('/organizer/opportunities');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleUpdate = async (payload) => {
    setSubmitting(true);
    try {
      await opportunityService.update(id, payload);
      toast.success('Opportunity updated successfully!');
      navigate('/organizer/opportunities');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Edit Opportunity"
      subtitle="Update listing details, skills, deadline, or publication status."
      actions={
        <Link to="/organizer/opportunities" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to Listings
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading opportunity..." />
      ) : (
        <OpportunityForm
          categories={categories}
          initialValues={opportunity}
          defaultOrganization={user?.organizationName || ''}
          isAdmin={user?.role === 'admin'}
          onSubmit={handleUpdate}
          loading={submitting}
          submitLabel="Update & Publish"
        />
      )}
    </DashboardLayout>
  );
};

export default EditOpportunity;
