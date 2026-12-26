import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { BadgeCheck, Building2, Camera, History, RefreshCw, Save } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { documentService, userService } from '../../services';
import useAuth from '../../hooks/useAuth';
import { formatDateTime, resolveAssetUrl } from '../../utils/formatters';

const OrganizationProfile = () => {
  const { setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [profile, setProfile] = useState(null);
  const [verification, setVerification] = useState(null);

  const { register, handleSubmit, reset, getValues } = useForm();

  const loadProfile = async () => {
    try {
      const [profRes, verRes] = await Promise.all([
        userService.getProfile(),
        userService.getVerificationStatus(),
      ]);
      const u = profRes.data?.user;
      setProfile(u);
      setVerification(verRes.data);
      setUser((prev) => ({ ...(prev || {}), ...u }));
      reset({
        name: u.name || '',
        phone: u.phone || '',
        organizationName: u.organizationName || '',
        organizationType: u.organizationType || '',
        organizationWebsite: u.organizationWebsite || '',
        organizationDescription: u.organizationDescription || '',
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const res = await userService.updateProfile(data);
      setProfile(res.data?.user);
      setUser((prev) => ({ ...(prev || {}), ...res.data?.user }));
      toast.success('Organization profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResubmit = async () => {
    setResubmitting(true);
    try {
      const vals = getValues();
      const res = await userService.resubmitVerification(vals);
      toast.success(res.message || 'Verification request resubmitted!');
      await loadProfile();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setResubmitting(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      await documentService.upload(file, 'logo');
      toast.success('Organization logo updated!');
      await loadProfile();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Organization Profile">
        <LoadingSpinner label="Loading organization profile..." />
      </DashboardLayout>
    );
  }

  const vStatus = verification?.verificationStatus || profile?.verificationStatus || 'pending';

  return (
    <DashboardLayout
      title="Organization Profile"
      subtitle="Keep your organization details accurate to maintain verification and student trust."
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="gradient-border-card space-y-6 rounded-2xl p-6 shadow-card sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-4">
              <div className="relative">
                {profile?.organizationLogo ? (
                  <img
                    src={resolveAssetUrl(profile.organizationLogo)}
                    alt={profile.organizationName}
                    className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#22D3EE]/40"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8B5CF6]/15 text-[#A78BFA] ring-1 ring-[#8B5CF6]/35">
                    <Building2 className="h-8 w-8" />
                  </div>
                )}
                <label
                  title="Upload organization logo"
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#8B5CF6] text-white shadow-glow transition-colors hover:bg-[#7C3AED]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                    disabled={uploadingLogo}
                  />
                </label>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#F8FAFC]">
                    {profile?.organizationName || 'Organization'}
                  </h2>
                  {vStatus === 'verified' && (
                    <BadgeCheck className="h-5 w-5 text-emerald-400" title="Verified Organization" />
                  )}
                </div>
                <p className="text-xs text-[#94A3B8]">{profile?.email}</p>
              </div>
            </div>

            <StatusBadge status={vStatus} />
          </div>

          {vStatus === 'rejected' && (verification?.rejectionReason || profile?.verificationNote) && (
            <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              <strong className="text-red-300">Rejection Reason:</strong>{' '}
              {verification?.rejectionReason || profile?.verificationNote}
            </div>
          )}

          {vStatus === 'suspended' && (verification?.suspensionReason || profile?.verificationNote) && (
            <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              <strong className="text-red-300">Suspension Reason:</strong>{' '}
              {verification?.suspensionReason || profile?.verificationNote}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Contact Full Name" required {...register('name', { required: true })} />
            <Input label="Phone Number" {...register('phone')} />
            <Input
              label="Organization Name"
              required
              {...register('organizationName', { required: true })}
            />
            <div>
              <label htmlFor="organizationType" className="label-text">
                Organization Type
              </label>
              <select id="organizationType" className="input-field" {...register('organizationType')}>
                <option value="Technology Company">Technology Company</option>
                <option value="Startup">Startup</option>
                <option value="University / College Club">University / College Club</option>
                <option value="Startup Incubator">Startup Incubator</option>
                <option value="Non-Profit / Foundation">Non-Profit / Foundation</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Input
                label="Organization Website"
                placeholder="https://yourcompany.com"
                {...register('organizationWebsite')}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="organizationDescription" className="label-text">
                Organization Description
              </label>
              <textarea
                id="organizationDescription"
                rows={4}
                className="input-field resize-y"
                {...register('organizationDescription')}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {vStatus === 'rejected' && (
              <Button
                type="button"
                variant="secondary"
                icon={RefreshCw}
                loading={resubmitting}
                onClick={handleResubmit}
              >
                Save & Resubmit Verification
              </Button>
            )}
            <Button type="submit" loading={saving} icon={Save}>
              Save Organization Profile
            </Button>
          </div>
        </form>

        {/* Verification History Timeline */}
        {verification?.verificationHistory?.length > 0 && (
          <div className="gradient-border-card rounded-2xl p-6 shadow-card">
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#F8FAFC]">
              <History className="h-4 w-4 text-[#22D3EE]" /> Verification History
            </h3>
            <div className="space-y-3">
              {[...verification.verificationHistory].reverse().map((entry, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-[#070812]/55 p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="text-[#94A3B8]">{formatDateTime(entry.changedAt)}</span>
                    </div>
                    {entry.note && <p className="mt-1.5 text-[#CBD5E1]">{entry.note}</p>}
                  </div>
                  {entry.changedBy?.name && (
                    <span className="text-[11px] text-[#64748B]">By {entry.changedBy.name}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default OrganizationProfile;
