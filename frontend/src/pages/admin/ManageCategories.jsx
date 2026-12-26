import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Edit3, PlusCircle, Power } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { categoryService } from '../../services';
import { AVAILABLE_CATEGORY_ICONS, getCategoryIcon } from '../../utils/iconMap';

const ManageCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    icon: 'Briefcase',
    color: '#8B5CF6',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    try {
      const res = await categoryService.getAll({ includeInactive: 'true' });
      setCategories(res.data?.categories || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', icon: 'Briefcase', color: '#8B5CF6', isActive: true });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description,
      icon: cat.icon || 'Briefcase',
      color: cat.color || '#8B5CF6',
      isActive: Boolean(cat.isActive),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await categoryService.update(editing._id, form);
        toast.success('Category updated.');
      } else {
        await categoryService.create(form);
        toast.success('Category created.');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat) => {
    try {
      await categoryService.update(cat._id, { isActive: !cat.isActive });
      toast.success(`"${cat.name}" ${cat.isActive ? 'deactivated' : 'activated'}.`);
      await loadCategories();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout
      title="Manage Categories"
      subtitle="Add, edit, or toggle active status for OpportunityHub categories."
      actions={
        <Button icon={PlusCircle} onClick={openCreate}>
          Add Category
        </Button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.icon);
            return (
              <div
                key={cat._id}
                className={`flex flex-col rounded-2xl border bg-[#0B1020]/70 backdrop-blur-xl p-5 shadow-soft ${
                  cat.isActive ? 'border-[rgba(148,163,184,0.16)]' : 'border-dashed border-[rgba(148,163,184,0.22)] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${cat.color || '#8B5CF6'}18`, color: cat.color || '#8B5CF6' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      cat.isActive
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-[rgba(148,163,184,0.12)] text-[#94A3B8]'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#F8FAFC]">{cat.name}</h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[#94A3B8]">
                  {cat.description}
                </p>
                <p className="mt-3 text-xs font-semibold text-[#94A3B8]">
                  {cat.opportunityCount ?? 0} published listing(s)
                </p>
                <div className="mt-4 flex items-center gap-2 border-t border-[rgba(148,163,184,0.12)] pt-3">
                  <Button variant="secondary" size="sm" icon={Edit3} onClick={() => openEdit(cat)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Power}
                    onClick={() => toggleActive(cat)}
                  >
                    {cat.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add New Category'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Fellowships"
          />
          <div>
            <label htmlFor="catDesc" className="label-text">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="catDesc"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field resize-y"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="catIcon" className="label-text">
                Icon
              </label>
              <select
                id="catIcon"
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                className="input-field"
              >
                {AVAILABLE_CATEGORY_ICONS.map((iconName) => (
                  <option key={iconName} value={iconName}>
                    {iconName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="catColor" className="label-text">
                Accent Color
              </label>
              <input
                id="catColor"
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-xl border border-[rgba(148,163,184,0.16)] p-1"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Update Category' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default ManageCategories;
