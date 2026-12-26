import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Input from '../common/Input';
import Button from '../common/Button';
import { Save, Send } from 'lucide-react';

const OpportunityForm = ({
  categories = [],
  initialValues = null,
  defaultOrganization = '',
  isAdmin = false,
  onSubmit,
  loading = false,
  submitLabel = 'Publish Opportunity',
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: '',
      category: '',
      organization: defaultOrganization,
      description: '',
      eligibility: '',
      requiredSkills: '',
      location: '',
      mode: 'Remote',
      paymentType: 'Paid',
      stipend: '',
      prize: '',
      duration: '',
      openings: 1,
      deadline: '',
      instructions: '',
      isFeatured: false,
    },
  });

  useEffect(() => {
    if (initialValues) {
      reset({
        title: initialValues.title || '',
        category: initialValues.category?._id || initialValues.category || '',
        organization: initialValues.organization || defaultOrganization,
        description: initialValues.description || '',
        eligibility: initialValues.eligibility || '',
        requiredSkills: Array.isArray(initialValues.requiredSkills)
          ? initialValues.requiredSkills.join(', ')
          : initialValues.requiredSkills || '',
        location: initialValues.location || '',
        mode: initialValues.mode || 'Remote',
        paymentType: initialValues.paymentType || 'Paid',
        stipend: initialValues.stipend || '',
        prize: initialValues.prize || '',
        duration: initialValues.duration || '',
        openings: initialValues.openings || 1,
        deadline: initialValues.deadline
          ? new Date(initialValues.deadline).toISOString().slice(0, 10)
          : '',
        instructions: initialValues.instructions || '',
        isFeatured: Boolean(initialValues.isFeatured),
      });
    }
  }, [initialValues, defaultOrganization, reset]);

  const submitWithStatus = (status) =>
    handleSubmit((data) => {
      onSubmit({
        ...data,
        openings: Number(data.openings) || 1,
        requiredSkills: data.requiredSkills
          ? data.requiredSkills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        status,
      });
    });

  return (
    <form className="space-y-6 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-soft sm:p-8">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Input
            label="Opportunity Title"
            required
            placeholder="e.g. Full-Stack Engineering Intern — Summer 2027"
            error={errors.title?.message}
            {...register('title', {
              required: 'Title is required',
              maxLength: { value: 160, message: 'Title cannot exceed 160 characters' },
            })}
          />
        </div>

        <div>
          <label htmlFor="category" className="label-text">
            Category <span className="text-red-500">*</span>
          </label>
          <select
            id="category"
            className="input-field"
            {...register('category', { required: 'Please select a category' })}
          >
            <option value="">Select category...</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1.5 text-xs font-medium text-red-400">{errors.category.message}</p>
          )}
        </div>

        <Input
          label="Organization Name"
          required
          placeholder="Your company, club, or institution"
          error={errors.organization?.message}
          {...register('organization', { required: 'Organization name is required' })}
        />

        <div className="md:col-span-2">
          <label htmlFor="description" className="label-text">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            rows={5}
            className="input-field resize-y"
            placeholder="Describe the role, responsibilities, event structure, learning outcomes, and perks..."
            {...register('description', {
              required: 'Description is required',
              minLength: { value: 30, message: 'Please provide at least 30 characters' },
            })}
          />
          {errors.description && (
            <p className="mt-1.5 text-xs font-medium text-red-400">{errors.description.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="eligibility" className="label-text">
            Eligibility Criteria <span className="text-red-500">*</span>
          </label>
          <textarea
            id="eligibility"
            rows={3}
            className="input-field resize-y"
            placeholder="Who can apply? e.g. B.Tech/BE/MCA students graduating in 2026–2028..."
            {...register('eligibility', { required: 'Eligibility criteria is required' })}
          />
          {errors.eligibility && (
            <p className="mt-1.5 text-xs font-medium text-red-400">{errors.eligibility.message}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <Input
            label="Required Skills"
            placeholder="React, Node.js, Python, Figma (comma separated)"
            helperText="Separate multiple skills with commas for better student discovery."
            {...register('requiredSkills')}
          />
        </div>

        <Input
          label="Location"
          required
          placeholder="e.g. Bengaluru, Mumbai, or Online"
          error={errors.location?.message}
          {...register('location', { required: 'Location is required' })}
        />

        <div>
          <label htmlFor="mode" className="label-text">
            Work / Event Mode <span className="text-red-500">*</span>
          </label>
          <select id="mode" className="input-field" {...register('mode', { required: true })}>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Onsite">Onsite</option>
          </select>
        </div>

        <div>
          <label htmlFor="paymentType" className="label-text">
            Payment Type
          </label>
          <select id="paymentType" className="input-field" {...register('paymentType')}>
            <option value="Paid">Paid</option>
            <option value="Unpaid">Unpaid</option>
          </select>
        </div>

        <Input
          label="Duration"
          placeholder="e.g. 3 Months, 36 Hours, 2 Days"
          {...register('duration')}
        />

        <Input
          label="Stipend (if applicable)"
          placeholder="e.g. ₹25,000 / month"
          {...register('stipend')}
        />

        <Input
          label="Prize / Grant (if applicable)"
          placeholder="e.g. $10,000 Prize Pool"
          {...register('prize')}
        />

        <Input
          label="Number of Openings"
          type="number"
          min={1}
          error={errors.openings?.message}
          {...register('openings', {
            required: 'Required',
            min: { value: 1, message: 'At least 1 opening' },
          })}
        />

        <Input
          label="Application Deadline"
          type="date"
          required
          error={errors.deadline?.message}
          {...register('deadline', { required: 'Deadline is required' })}
        />

        <div className="md:col-span-2">
          <label htmlFor="instructions" className="label-text">
            Application Instructions
          </label>
          <textarea
            id="instructions"
            rows={3}
            className="input-field resize-y"
            placeholder="Optional instructions for applicants (portfolio links, GitHub, pitch deck, etc.)"
            {...register('instructions')}
          />
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2.5 md:col-span-2">
            <input
              id="isFeatured"
              type="checkbox"
              className="h-4 w-4 rounded border-[rgba(148,163,184,0.22)] text-[#A78BFA] focus:ring-brand-500"
              {...register('isFeatured')}
            />
            <label htmlFor="isFeatured" className="text-sm font-medium text-[#E2E8F0]">
              Mark as Featured opportunity on the landing page
            </label>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[rgba(148,163,184,0.12)] pt-5">
        <Button
          type="button"
          variant="secondary"
          icon={Save}
          loading={loading}
          onClick={submitWithStatus('Draft')}
        >
          Save as Draft
        </Button>
        <Button
          type="button"
          variant="primary"
          icon={Send}
          loading={loading}
          onClick={submitWithStatus('Published')}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default OpportunityForm;
