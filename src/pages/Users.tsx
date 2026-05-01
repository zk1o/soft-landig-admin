import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { PlusIcon, Edit2Icon, Trash2Icon, XCircleIcon } from 'lucide-react';
interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'employee';
  status: 'active' | 'disabled';
  company?: string;
  avatar?: string;
  companyName?: string;
  companyAddress?: string;
  sector?: string;
  companyEmail?: string;
  managerPhoneNumber?: string;
}
type Role = 'admin' | 'manager' | 'employee';
interface UserForm {
  name: string;
  email: string;
  password: string;
  role: Role;
  companyName: string;
  companyAddress: string;
  sector: string;
  companyEmail: string;
  managerPhoneNumber: string;
}

const defaultFormState: UserForm = {
  name: '',
  email: '',
  password: '',
  role: 'admin',
  companyName: '',
  companyAddress: '',
  sector: '',
  companyEmail: '',
  managerPhoneNumber: ''
};

const FormField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}> = ({ label, value, onChange, type = 'text', placeholder }) => (
  <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
    <span className="font-medium">{label}</span>
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      type={type}
      placeholder={placeholder}
      className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
    />
  </label>
);

const SelectField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}> = ({ label, value, onChange, options }) => (
  <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
    <span className="font-medium">{label}</span>
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20">
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export const Users: React.FC = () => {
  const { t } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [formState, setFormState] = useState<UserForm>(defaultFormState);
  const [users, setUsers] = useState<User[]>([
  {
    id: '1',
    name: 'Ahmed Ali',
    email: 'ahmed@softlanding.com',
    role: 'admin',
    status: 'active',
    company: 'Soft Landing'
  },
  {
    id: '2',
    name: 'Sarah Smith',
    email: 'sarah@technova.com',
    role: 'manager',
    status: 'active',
    company: 'TechNova Solutions'
  },
  {
    id: '3',
    name: 'Mohammed K.',
    email: 'mohammed@globalind.com',
    role: 'employee',
    status: 'active',
    company: 'Global Industries'
  },
  {
    id: '4',
    name: 'Fatima N.',
    email: 'fatima@desertstartups.com',
    role: 'manager',
    status: 'disabled',
    company: 'Desert Startups'
  },
  {
    id: '5',
    name: 'Omar H.',
    email: 'omar@futureretail.com',
    role: 'employee',
    status: 'active',
    company: 'Future Retail'
  },
  {
    id: '6',
    name: 'Layla M.',
    email: 'layla@oasistech.com',
    role: 'employee',
    status: 'active',
    company: 'Oasis Tech'
  },
  {
    id: '7',
    name: 'John Doe',
    email: 'john@softlanding.com',
    role: 'manager',
    status: 'active',
    company: 'Soft Landing'
  }]
  );
  const toggleStatus = (id: string) => {
    setUsers(
      users.map((u) =>
      u.id === id ?
      {
        ...u,
        status: u.status === 'active' ? 'disabled' : 'active'
      } :
      u
      )
    );
  };

  const openAddUserModal = () => {
    setIsEditMode(false);
    setSelectedUserId(null);
    setFormState(defaultFormState);
    setIsModalOpen(true);
  };

  const openEditUserModal = (user: User) => {
    setIsEditMode(true);
    setSelectedUserId(user.id);
    setFormState({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      companyName: user.companyName ?? user.company ?? '',
      companyAddress: user.companyAddress ?? '',
      sector: user.sector ?? '',
      companyEmail: user.companyEmail ?? '',
      managerPhoneNumber: user.managerPhoneNumber ?? ''
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedUserId(null);
    setIsEditMode(false);
    setFormState(defaultFormState);
  };

  const handleFormChange = (field: keyof UserForm, value: string) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleUserSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const userData: User = {
      id: selectedUserId ?? `${Date.now()}`,
      name: formState.name,
      email: formState.email,
      role: formState.role,
      status: 'active',
      company: formState.role === 'manager' ? formState.companyName : undefined,
      companyName: formState.role === 'manager' ? formState.companyName : undefined,
      companyAddress: formState.role === 'manager' ? formState.companyAddress : undefined,
      sector: formState.role === 'manager' ? formState.sector : undefined,
      companyEmail: formState.role === 'manager' ? formState.companyEmail : undefined,
      managerPhoneNumber: formState.role === 'manager' ? formState.managerPhoneNumber : undefined
    };

    if (isEditMode && selectedUserId) {
      setUsers((prev) => prev.map((user) => user.id === selectedUserId ? { ...user, ...userData } : user));
    } else {
      setUsers((prev) => [...prev, userData]);
    }

    closeModal();
  };

  const handleDeleteUser = (id: string) => {
    setUsers((prev) => prev.filter((user) => user.id !== id));
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      case 'manager':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'employee':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  };
  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy dark:text-cream-dark mb-2">
            {t('users')}
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            Manage system users, roles, and access permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddUserModal}
          className="flex items-center gap-2 px-5 py-2.5 bg-gold hover:bg-gold-dark text-white rounded-xl shadow-md hover:shadow-lg transition-all duration-200 font-medium">
          <PlusIcon size={18} />
          {t('add')} {t('users')}
        </button>
      </div>

      <div className="bg-white dark:bg-navy-card rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-navy-light/20 text-gray-500 dark:text-gray-400 text-sm border-b border-gray-100 dark:border-navy-light">
                <th className="px-6 py-4 font-medium">{t('name')}</th>
                <th className="px-6 py-4 font-medium">{t('role')}</th>
                <th className="px-6 py-4 font-medium">{t('company')}</th>
                <th className="px-6 py-4 font-medium">{t('status')}</th>
                <th className="px-6 py-4 font-medium text-center">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-navy-light text-sm">
              {users.map((user) =>
              <tr
                key={user.id}
                className={`hover:bg-gray-50/50 dark:hover:bg-navy-light/10 transition-colors ${user.status === 'disabled' ? 'opacity-60' : ''}`}>
                
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-navy/10 dark:bg-cream/10 flex items-center justify-center text-navy dark:text-cream-dark font-bold">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-navy dark:text-cream-dark">
                          {user.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                    
                      {t(user.role as any)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                    {user.company}
                  </td>
                  <td className="px-6 py-4">
                    <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${user.status === 'active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                    
                      {t(user.status as any)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-3">
                      <label
                      className="relative inline-flex items-center cursor-pointer"
                      title={
                      user.status === 'active' ?
                      'Disable User' :
                      'Enable User'
                      }>
                      
                        <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={user.status === 'active'}
                        onChange={() => toggleStatus(user.id)} />
                      
                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-green-500"></div>
                      </label>
                      <button
                        type="button"
                        onClick={() => openEditUserModal(user)}
                        className="p-1.5 text-gray-400 hover:text-gold hover:bg-gold/10 rounded-md transition-colors"
                        title="Edit User">
                        <Edit2Icon size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-100 rounded-md transition-colors"
                        title="Delete User">
                        <Trash2Icon size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-navy-card border border-gray-200 dark:border-navy-light shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-navy-light p-6">
              <div>
                <h2 className="text-2xl font-semibold text-navy dark:text-cream-dark">
                  {isEditMode ? 'Edit User' : 'Add User'}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {isEditMode ? 'Update user details' : 'Create a new user'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-2 text-gray-400 hover:text-navy dark:hover:text-cream-dark transition-colors">
                <XCircleIcon size={20} />
              </button>
            </div>
            <form onSubmit={handleUserSubmit} className="space-y-6 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label={t('name')}
                  value={formState.name}
                  onChange={(value) => handleFormChange('name', value)}
                  placeholder="Enter name"
                />
                <FormField
                  label={t('email')}
                  value={formState.email}
                  onChange={(value) => handleFormChange('email', value)}
                  type="email"
                  placeholder="Enter email"
                />
                <FormField
                  label="Password"
                  value={formState.password}
                  onChange={(value) => handleFormChange('password', value)}
                  type="password"
                  placeholder="Enter password"
                />
                <SelectField
                  label={t('role')}
                  value={formState.role}
                  onChange={(value) => handleFormChange('role', value as Role)}
                  options={[
                    { value: 'admin', label: t('admin') },
                    { value: 'manager', label: 'Company Manager' },
                    { value: 'employee', label: t('employee') }
                  ]}
                />
              </div>

              {formState.role === 'manager' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Company Name"
                    value={formState.companyName}
                    onChange={(value) => handleFormChange('companyName', value)}
                    placeholder="Enter company name"
                  />
                  <FormField
                    label="Company Email"
                    value={formState.companyEmail}
                    onChange={(value) => handleFormChange('companyEmail', value)}
                    type="email"
                    placeholder="Enter company email"
                  />
                  <FormField
                    label="Company Address"
                    value={formState.companyAddress}
                    onChange={(value) => handleFormChange('companyAddress', value)}
                    placeholder="Enter company address"
                  />
                  <FormField
                    label="Sector"
                    value={formState.sector}
                    onChange={(value) => handleFormChange('sector', value)}
                    placeholder="Enter sector"
                  />
                  <FormField
                    label="Manager Phone Number"
                    value={formState.managerPhoneNumber}
                    onChange={(value) => handleFormChange('managerPhoneNumber', value)}
                    placeholder="Enter manager phone"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-navy-light">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-2xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-600 dark:border-navy-light dark:bg-navy-card dark:text-gray-300 hover:bg-gray-50 transition-colors">
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-gold px-5 py-3 text-sm font-medium text-white hover:bg-gold-dark transition-colors">
                  {isEditMode ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>);

};