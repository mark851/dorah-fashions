import React, { useMemo, useState } from 'react';
import { Edit3, Search, ShieldAlert, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { UserRoleType, formatUGX } from '../../types/store';
import { useStore } from '../../context/StoreContext';

export const AdminUsersTab: React.FC = () => {
  const {
    userDirectory,
    grantAdminRole,
    revokeAdminRole,
    updateUserProfile,
    deleteUserProfile,
  } = useStore();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ADMINS' | 'CUSTOMERS'>('ALL');
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignUid, setAssignUid] = useState('');
  const [assignEmail, setAssignEmail] = useState('');

  const [editingUser, setEditingUser] = useState<{
    uid: string;
    displayName: string;
    email: string;
  } | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return userDirectory
      .filter((u) => {
        if (roleFilter === 'ADMINS') {
          return u.role === UserRoleType.ADMIN || u.role === UserRoleType.SUPER_ADMIN;
        }
        if (roleFilter === 'CUSTOMERS') {
          return u.role === UserRoleType.CUSTOMER;
        }
        return true;
      })
      .filter((u) => {
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.uid.toLowerCase().includes(q)
        );
      });
  }, [userDirectory, search, roleFilter]);

  const totalCount = userDirectory.length;
  const registeredCount = userDirectory.filter((u) => u.isRegisteredAccount).length;
  const adminCount = userDirectory.filter(
    (u) => u.role === UserRoleType.ADMIN || u.role === UserRoleType.SUPER_ADMIN,
  ).length;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6A5243]">
            Total Users
          </p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16] mt-1">
            {totalCount}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6A5243]">
            Registered Accounts
          </p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16] mt-1">
            {registeredCount}
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6A5243]">
            Verified Administrators
          </p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16] mt-1">
            {adminCount}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-[#6A5243] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or UID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs"
            />
          </div>

          {(['ALL', 'ADMINS', 'CUSTOMERS'] as const).map((rf) => (
            <button
              key={rf}
              type="button"
              onClick={() => setRoleFilter(rf)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                roleFilter === rf
                  ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                  : 'bg-white border-[#E2D5C3] text-[#6A5243]'
              }`}
            >
              {rf === 'ALL' ? 'All Roles' : rf === 'ADMINS' ? 'Admins' : 'Customers'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAssignModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5 text-[#C5A059]" />
          <span>Assign Admin Role by UID</span>
        </button>
      </div>

      {/* Directory List */}
      <div className="space-y-3">
        {filteredUsers.map((u) => (
          <article
            key={u.uid}
            className="p-4 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A37E3B]">
                {u.role} · {u.isRegisteredAccount ? 'Registered Account' : 'Order Guest'} · UID:{' '}
                <span className="font-mono-tabular">{u.uid}</span>
              </p>
              <h4 className="font-display text-2xl font-semibold text-[#2C1E16]">
                {u.displayName}
              </h4>
              <p className="text-xs text-[#6A5243]">
                {u.email}
                {u.orderCount > 0 &&
                  ` · ${u.orderCount} orders (${formatUGX(u.totalSpent)})`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {u.role === UserRoleType.CUSTOMER && (
                <button
                  type="button"
                  onClick={() => grantAdminRole(u.uid, u.email)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5ECD8] border border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#A37E3B]" />
                  <span>Make Admin</span>
                </button>
              )}

              {u.role === UserRoleType.ADMIN && (
                <button
                  type="button"
                  onClick={() => revokeAdminRole(u.uid, u.email)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E2D5C3] text-xs font-semibold text-[#9A3412] cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Revoke Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setEditingUser({
                    uid: u.uid,
                    displayName: u.displayName,
                    email: u.email,
                  })
                }
                aria-label={`Edit ${u.displayName}`}
                className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#2C1E16] cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>

              {u.role !== UserRoleType.SUPER_ADMIN && (
                <button
                  type="button"
                  onClick={() => deleteUserProfile(u.uid)}
                  aria-label={`Delete ${u.displayName}`}
                  className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#9A3412] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Assign Admin Modal */}
      {assignModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (grantAdminRole(assignUid, assignEmail)) {
                setAssignUid('');
                setAssignEmail('');
                setAssignModalOpen(false);
              }
            }}
            className="w-full max-w-md bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
                Assign Admin Role by UID
              </h3>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={assignUid}
              onChange={(e) => setAssignUid(e.target.value)}
              placeholder="User UID (e.g. usr_admin_kampala)"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs font-mono-tabular"
            />
            <input
              type="email"
              required
              value={assignEmail}
              onChange={(e) => setAssignEmail(e.target.value)}
              placeholder="Staff Email Address"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                Grant Admin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (updateUserProfile(editingUser.uid, editingUser.displayName, editingUser.email)) {
                setEditingUser(null);
              }
            }}
            className="w-full max-w-md bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              Edit User Profile
            </h3>
            <input
              type="text"
              required
              value={editingUser.displayName}
              onChange={(e) =>
                setEditingUser({ ...editingUser, displayName: e.target.value })
              }
              placeholder="Display Name"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <input
              type="email"
              required
              value={editingUser.email}
              onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
              placeholder="Email"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
