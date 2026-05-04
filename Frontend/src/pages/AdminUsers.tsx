import React, { useEffect, useState } from 'react';
import { UserProfile } from '../types';
import { Users, Shield, ShieldAlert, Search, Filter, MoreVertical, Ban, CheckCircle, Download, MessageSquareText, X } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { exportToExcel } from '../utils/exportUtils';
import { blockAdminUser, fetchAdminUsers, unblockAdminUser, updateAdminUser } from '../services/adminUsersApi';

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const fetchedUsers = await fetchAdminUsers();
        setUsers(fetchedUsers);
      } catch (error) {
        console.error('Error fetching users:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    void fetchUsers();
  }, []);

  const toggleUserRole = async (userId: string, currentRole: 'user' | 'admin') => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      const updatedUser = await updateAdminUser(userId, { role: newRole });
      setUsers(prev => prev.map(u => u.uid === userId ? updatedUser : u));
      toast.success(`User role updated to ${newRole}`);
    } catch (error) {
      console.error('Error updating user role:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update user role');
    }
  };

  const toggleUserBlock = async (userId: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    try {
      const updatedUser = newStatus ? await blockAdminUser(userId) : await unblockAdminUser(userId);
      setUsers(prev => prev.map(u => u.uid === userId ? updatedUser : u));
      toast.success(`User ${newStatus ? 'blocked' : 'unblocked'} successfully`);
    } catch (error) {
      console.error('Error updating user block status:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update user status');
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const exportData = filteredUsers.map(user => ({
      'Display Name': user.displayName,
      'Email': user.email,
      'Role': user.role,
      'Status': user.isBlocked ? 'Blocked' : 'Active',
      'Joined Date': new Date(user.createdAt).toLocaleDateString(),
      'UID': user.uid
    }));
    exportToExcel(exportData, `users_export_${new Date().toISOString().split('T')[0]}`, 'Users');
    toast.success('Users data exported to Excel');
  };

  const updateCustomMessage = async () => {
    if (!editingUser) return;
    setIsUpdating(true);
    try {
      const updatedUser = await updateAdminUser(editingUser.uid, { customAutoMessage: customMessage });
      setUsers(prev => prev.map(u => u.uid === editingUser.uid ? updatedUser : u));
      toast.success('Custom auto message updated');
      setEditingUser(null);
    } catch (error) {
      console.error('Error updating custom message:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update custom auto message');
    } finally {
      setIsUpdating(false);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">User Management</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Manage your customers and staff</p>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-6 py-4 bg-white border border-zinc-100 rounded-2xl text-sm font-bold hover:bg-zinc-50 transition-all whitespace-nowrap"
            >
              <Download size={18} />
              Export Excel
            </button>
            <div className="relative flex-grow md:w-80">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full !pl-16 pr-4 py-4 bg-white border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
              />
            </div>
          </div>
        </div>

        <div className="minimal-card overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                  <th className="px-8 py-5">User</th>
                  <th className="px-8 py-5">Role</th>
                  <th className="px-8 py-5">Joined</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {filteredUsers.map((user) => (
                  <tr key={user.uid} className="hover:bg-zinc-50 transition-all">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center font-bold text-zinc-400">
                          {user.displayName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold">{user.displayName}</p>
                          <p className="text-xs text-zinc-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-2">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full flex items-center gap-2 w-fit ${
                          user.role === 'admin' ? 'bg-black text-white' : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          {user.role === 'admin' ? <Shield size={12} /> : <Users size={12} />}
                          {user.role}
                        </span>
                        {user.isBlocked && (
                          <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full flex items-center gap-2 w-fit bg-red-50 text-red-600">
                            <Ban size={12} />
                            Blocked
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-sm text-zinc-400 font-medium">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => {
                            setEditingUser(user);
                            setCustomMessage(user.customAutoMessage || '');
                          }}
                          className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                          title="Set Custom Auto Message"
                        >
                          <MessageSquareText size={18} />
                        </button>
                        <button 
                          onClick={() => toggleUserRole(user.uid, user.role)}
                          className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                          title="Toggle Role"
                        >
                          {user.role === 'admin' ? <ShieldAlert size={18} /> : <Shield size={18} />}
                        </button>
                        <button 
                          onClick={() => toggleUserBlock(user.uid, !!user.isBlocked)}
                          className={`p-2 rounded-xl transition-all ${
                            user.isBlocked 
                              ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                              : 'text-zinc-400 hover:bg-red-50 hover:text-red-500'
                          }`}
                          title={user.isBlocked ? "Unblock User" : "Block User"}
                        >
                          {user.isBlocked ? <CheckCircle size={18} /> : <Ban size={18} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Custom Message Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[2.5rem] p-10 w-full max-w-lg shadow-2xl space-y-8"
          >
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Custom Auto Message</h2>
                <p className="text-zinc-400 font-bold uppercase tracking-widest text-[10px] mt-1">For {editingUser.displayName}</p>
              </div>
              <button onClick={() => setEditingUser(null)} className="p-3 hover:bg-zinc-100 rounded-full transition-all">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-2">Message Content</label>
              <textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Enter a custom greeting for this user..."
                className="minimal-input w-full h-40 py-6 px-8 resize-none"
              />
              <p className="text-[10px] text-zinc-400 italic ml-2">
                If empty, the global auto-message will be used.
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                onClick={() => setEditingUser(null)}
                className="flex-1 px-8 py-5 bg-zinc-100 text-zinc-600 rounded-2xl font-bold text-sm hover:bg-zinc-200 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={updateCustomMessage}
                disabled={isUpdating}
                className="flex-1 px-8 py-5 bg-black text-white rounded-2xl font-bold text-sm hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100"
              >
                {isUpdating ? 'Updating...' : 'Save Message'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
