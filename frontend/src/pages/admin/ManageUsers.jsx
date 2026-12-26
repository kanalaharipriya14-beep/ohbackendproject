import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download, Search, UserCheck, UserX } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import Button from '../../components/common/Button';
import { adminService } from '../../services';
import { formatDate } from '../../utils/formatters';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('All');
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({
        role: role !== 'All' ? role : undefined,
        status: status !== 'All' ? status : undefined,
        search: search.trim() || undefined,
        limit: 50,
      });
      setUsers(res.data?.users || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [role, status, search]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 250);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleToggleStatus = async (user) => {
    try {
      await adminService.updateUserStatus(user._id, !user.isActive);
      toast.success(`${user.name} ${user.isActive ? 'suspended' : 'reactivated'}.`);
      await loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await adminService.downloadCsv('users');
      toast.success('Users CSV exported via Node.js stream!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <DashboardLayout
      title="Manage Users"
      subtitle="View, filter, activate, suspend, and export student and organizer accounts."
      actions={
        <Button variant="secondary" icon={Download} loading={exporting} onClick={handleExport}>
          Export CSV
        </Button>
      }
    >
      <div className="mb-6 grid gap-3 rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl p-4 shadow-soft sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, college..."
            className="input-field py-2 pl-9 text-xs"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field py-2 text-xs">
          <option value="All">All Roles</option>
          <option value="student">Students</option>
          <option value="organizer">Organizers</option>
          <option value="admin">Admins</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field py-2 text-xs">
          <option value="All">All Account States</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <SkeletonLoader count={5} type="table" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#0B1020]/70 backdrop-blur-xl shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[rgba(148,163,184,0.12)] bg-[#0B1020] text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Institution / Org</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-[#0B1020]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#F8FAFC]">{u.name}</p>
                      <p className="text-xs text-[#94A3B8]">{u.email}</p>
                    </td>
                    <td className="px-5 py-4 capitalize text-[#94A3B8]">{u.role}</td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">
                      {u.organizationName || u.college || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#94A3B8]">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={u.isActive ? 'active' : 'suspended'} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      {u.role !== 'admin' ? (
                        <Button
                          size="sm"
                          variant={u.isActive ? 'secondary' : 'success'}
                          icon={u.isActive ? UserX : UserCheck}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </Button>
                      ) : (
                        <span className="text-xs text-[#64748B]">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ManageUsers;
