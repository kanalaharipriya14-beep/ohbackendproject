import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  Camera,
  Download,
  FileText,
  Save,
  Trash2,
  Upload,
  Award,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { documentService, userService } from '../../services';
import useAuth from '../../hooks/useAuth';
import { formatDate, formatFileSize, resolveAssetUrl } from '../../utils/formatters';

const StudentProfile = () => {
  const { setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [uploadingType, setUploadingType] = useState(null);

  const { register, handleSubmit, reset } = useForm();

  const loadProfile = async () => {
    try {
      const res = await userService.getProfile();
      const u = res.data?.user;
      setProfile(u);
      setDocuments(res.data?.documents || []);
      setUser((prev) => ({ ...(prev || {}), ...u }));
      reset({
        name: u.name || '',
        phone: u.phone || '',
        bio: u.bio || '',
        college: u.college || '',
        degree: u.degree || '',
        branch: u.branch || '',
        academicYear: u.academicYear || '',
        skills: (u.skills || []).join(', '),
        careerInterests: (u.careerInterests || []).join(', '),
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

  const onSave = async (data) => {
    setSaving(true);
    try {
      const res = await userService.updateProfile({
        ...data,
        skills: data.skills
          ? data.skills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        careerInterests: data.careerInterests
          ? data.careerInterests
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      });
      setProfile(res.data?.user);
      setUser((prev) => ({ ...(prev || {}), ...res.data?.user }));
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (e, documentType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingType(documentType);
    try {
      await documentService.upload(file, documentType);
      toast.success(`${documentType.charAt(0).toUpperCase() + documentType.slice(1)} uploaded!`);
      await loadProfile();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingType(null);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (docId) => {
    try {
      await documentService.remove(docId);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
      toast.success('Document removed.');
      await loadProfile();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="My Profile">
        <LoadingSpinner label="Loading profile..." />
      </DashboardLayout>
    );
  }

  const resumes = documents.filter((d) => d.documentType === 'resume');
  const certificates = documents.filter((d) => d.documentType === 'certificate');

  return (
    <DashboardLayout
      title="My Profile & Documents"
      subtitle="Keep your academic profile, skills, resume, and certificates ready for quick applications."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Profile Form */}
        <div className="lg:col-span-8">
          <form
            onSubmit={handleSubmit(onSave)}
            className="space-y-6 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-6 shadow-soft"
          >
            {/* Avatar & Completion */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(148,163,184,0.12)] pb-5">
              <div className="flex items-center gap-4">
                <div className="relative">
                  {profile?.profileImage ? (
                    <img
                      src={resolveAssetUrl(profile.profileImage)}
                      alt={profile.name}
                      className="h-16 w-16 rounded-2xl object-cover ring-2 ring-brand-100"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-2xl font-bold text-white">
                      {profile?.name?.charAt(0)?.toUpperCase() || 'S'}
                    </div>
                  )}
                  <label
                    title="Upload profile photo"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#F8FAFC] text-white shadow hover:bg-brand-600"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleUpload(e, 'profile')}
                      className="hidden"
                      disabled={uploadingType === 'profile'}
                    />
                  </label>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#F8FAFC]">{profile?.name}</h2>
                  <p className="text-xs text-[#94A3B8]">{profile?.email}</p>
                </div>
              </div>
              <div className="rounded-xl bg-[#8B5CF6]/15 px-3.5 py-2 text-center">
                <p className="text-[10px] font-semibold uppercase text-[#A78BFA]">Completion</p>
                <p className="text-lg font-extrabold text-[#C4B5FD]">
                  {profile?.profileCompletion ?? 0}%
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full Name" required {...register('name', { required: true })} />
              <Input label="Phone Number" {...register('phone')} />
              <Input label="College / University" {...register('college')} />
              <Input label="Degree" {...register('degree')} />
              <Input label="Branch / Major" {...register('branch')} />
              <div>
                <label htmlFor="academicYear" className="label-text">
                  Academic Year
                </label>
                <select id="academicYear" className="input-field" {...register('academicYear')}>
                  <option value="">Select...</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Recent Graduate">Recent Graduate</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Skills"
                  placeholder="React, Node.js, Python, SQL, Figma"
                  helperText="Comma-separated list used for opportunity recommendations."
                  {...register('skills')}
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Career Interests"
                  placeholder="Internships, Hackathons, Startup Opportunities"
                  helperText="Comma-separated areas you want to explore."
                  {...register('careerInterests')}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bio" className="label-text">
                  Short Bio
                </label>
                <textarea
                  id="bio"
                  rows={3}
                  className="input-field resize-y"
                  placeholder="Tell organizers about your goals, projects, and strengths..."
                  {...register('bio')}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={saving} icon={Save}>
                Save Changes
              </Button>
            </div>
          </form>
        </div>

        {/* Right: Resumes & Certificates */}
        <div className="space-y-6 lg:col-span-4">
          {/* Resumes */}
          <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
                <FileText className="h-4 w-4 text-brand-500" /> Resumes
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#8B5CF6]/15 px-2.5 py-1.5 text-xs font-semibold text-[#A78BFA] hover:bg-brand-100">
                <Upload className="h-3.5 w-3.5" />
                {uploadingType === 'resume' ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => handleUpload(e, 'resume')}
                  className="hidden"
                  disabled={uploadingType === 'resume'}
                />
              </label>
            </div>
            <p className="mb-3 text-[11px] text-[#64748B]">PDF, DOC, or DOCX · Max 5 MB</p>

            {resumes.length === 0 ? (
              <p className="rounded-xl bg-[#0B1020] py-5 text-center text-xs text-[#94A3B8]">
                No resumes uploaded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {resumes.map((doc) => (
                  <div
                    key={doc._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(148,163,184,0.12)] bg-[#0B1020] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                        {doc.originalName}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {formatFileSize(doc.fileSize)} · {formatDate(doc.uploadedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={documentService.getDownloadUrl(doc._id)}
                        aria-label="Download resume"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#0B1020]/70 backdrop-blur-xl hover:text-[#A78BFA]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc._id)}
                        aria-label="Delete resume"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#0B1020]/70 backdrop-blur-xl hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certificates */}
          <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
                <Award className="h-4 w-4 text-emerald-500" /> Certificates
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-100">
                <Upload className="h-3.5 w-3.5" />
                {uploadingType === 'certificate' ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => handleUpload(e, 'certificate')}
                  className="hidden"
                  disabled={uploadingType === 'certificate'}
                />
              </label>
            </div>
            <p className="mb-3 text-[11px] text-[#64748B]">PDF, JPG, PNG, or WEBP · Max 5 MB</p>

            {certificates.length === 0 ? (
              <p className="rounded-xl bg-[#0B1020] py-5 text-center text-xs text-[#94A3B8]">
                No certificates uploaded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {certificates.map((doc) => (
                  <div
                    key={doc._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(148,163,184,0.12)] bg-[#0B1020] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                        {doc.originalName}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {formatFileSize(doc.fileSize)} · {formatDate(doc.uploadedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={documentService.getDownloadUrl(doc._id)}
                        aria-label="Download certificate"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#0B1020]/70 backdrop-blur-xl hover:text-[#A78BFA]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc._id)}
                        aria-label="Delete certificate"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#0B1020]/70 backdrop-blur-xl hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentProfile;
