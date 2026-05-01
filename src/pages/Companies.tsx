import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import {
  BuildingIcon,
  SearchIcon,
  MoreHorizontalIcon,
  MapPinIcon,
  CalendarIcon,
  XCircleIcon } from
'lucide-react';
import { motion } from 'framer-motion';
interface Company {
  id: string;
  name: string;
  type: string;
  status: 'active' | 'pending' | 'suspended';
  registrationDate: string;
  location: string;
  address: string;
  sector: string;
  email: string;
  representativeName: string;
  phoneNumber: string;
  logo?: string;
}
const initialFormState: Omit<Company, 'logo'> = {
  id: '',
  name: '',
  type: 'tech',
  status: 'active',
  registrationDate: '',
  location: '',
  address: '',
  sector: '',
  email: '',
  representativeName: '',
  phoneNumber: ''
};
export const Companies: React.FC = () => {
  const { t, language } = useAppContext();
  const isRtl = language === 'ar';
  const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');
  const [viewCompany, setViewCompany] = useState<Company | null>(null);
  const [editCompany, setEditCompany] = useState<Company | null>(null);
  const [formState, setFormState] = useState<Omit<Company, 'logo'>>(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Company[]>([
  {
    id: '1',
    name: 'TechNova Solutions',
    type: 'tech',
    status: 'active',
    registrationDate: '2023-01-15',
    location: 'Dubai Internet City',
    address: 'Dubai Internet City, Dubai',
    sector: 'Technology',
    email: 'contact@technova.com',
    representativeName: 'Ahmed Ali',
    phoneNumber: '+971 50 123 4567'
  },
  {
    id: '2',
    name: 'Global Industries',
    type: 'industrial',
    status: 'pending',
    registrationDate: '2023-11-02',
    location: 'Jebel Ali Free Zone',
    address: 'Jebel Ali Free Zone, Dubai',
    sector: 'Industrial',
    email: 'info@globalind.com',
    representativeName: 'Sarah Smith',
    phoneNumber: '+971 50 234 5678'
  },
  {
    id: '3',
    name: 'Desert Startups',
    type: 'startup',
    status: 'active',
    registrationDate: '2022-08-20',
    location: 'Abu Dhabi Hub',
    address: 'Abu Dhabi Hub, Abu Dhabi',
    sector: 'Startup',
    email: 'hello@desertstartups.com',
    representativeName: 'Mohammed K.',
    phoneNumber: '+971 50 345 6789'
  },
  {
    id: '4',
    name: 'Future Retail',
    type: 'commercial',
    status: 'suspended',
    registrationDate: '2021-05-10',
    location: 'Downtown Dubai',
    address: 'Downtown Dubai, Dubai',
    sector: 'Retail',
    email: 'support@futureretail.com',
    representativeName: 'Fatima N.',
    phoneNumber: '+971 50 456 7890'
  },
  {
    id: '5',
    name: 'Oasis Tech',
    type: 'tech',
    status: 'active',
    registrationDate: '2023-09-05',
    location: 'Dubai Silicon Oasis',
    address: 'Dubai Silicon Oasis, Dubai',
    sector: 'Technology',
    email: 'team@oasistech.com',
    representativeName: 'Omar H.',
    phoneNumber: '+971 50 567 8901'
  },
  {
    id: '6',
    name: 'Pioneer Manufacturing',
    type: 'industrial',
    status: 'active',
    registrationDate: '2020-12-12',
    location: 'Sharjah Industrial Area',
    address: 'Sharjah Industrial Area, Sharjah',
    sector: 'Manufacturing',
    email: 'contact@pioneermanufacturing.com',
    representativeName: 'Layla M.',
    phoneNumber: '+971 50 678 9012'
  },
  {
    id: '7',
    name: 'NextGen Commerce',
    type: 'commercial',
    status: 'pending',
    registrationDate: '2023-10-28',
    location: 'Business Bay',
    address: 'Business Bay, Dubai',
    sector: 'Commerce',
    email: 'info@nextgencommerce.com',
    representativeName: 'John Doe',
    phoneNumber: '+971 50 789 0123'
  },
  {
    id: '8',
    name: 'Alpha Innovations',
    type: 'startup',
    status: 'active',
    registrationDate: '2023-03-15',
    location: 'DIFC',
    address: 'DIFC, Dubai',
    sector: 'Innovation',
    email: 'contact@alphainnovations.com',
    representativeName: 'Jane Smith',
    phoneNumber: '+971 50 890 1234'
  }]
  );
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'suspended':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  };
  const sectorOptions = [
    { value: 'Tech', label: 'tech' },
    { value: 'Industrial', label: 'industrial' },
    { value: 'Startup', label: 'startup' },
    { value: 'Commercial', label: 'commercial' }
  ];

  const statusOptions = [
    { value: 'all' as const, label: 'all' },
    { value: 'active' as const, label: 'statusActive' },
    { value: 'pending' as const, label: 'statusPending' },
    { value: 'suspended' as const, label: 'statusDisabled' }
  ];

  const filteredCompanies = companies.filter((company) =>
    filter === 'all' ? true : company.status === filter
  );

  const openCompanyProfile = (company: Company) => {
    setViewCompany(company);
    setDropdownOpen(null);
  };

  const closeProfileModal = () => {
    setViewCompany(null);
  };

  const openEditCompany = (company: Company) => {
    setEditCompany(company);
    setDropdownOpen(null);
    setFormState({ ...company });
    setFormErrors({});
  };

  const closeEditModal = () => {
    setEditCompany(null);
    setFormErrors({});
  };

  const toggleDropdown = (companyId: string) => {
    setDropdownOpen(dropdownOpen === companyId ? null : companyId);
  };

  const handleAction = (action: 'view' | 'edit', company: Company) => {
    if (action === 'view') {
      openCompanyProfile(company);
    } else {
      openEditCompany(company);
    }
  };

  const getStatusLabel = (status: Company['status']) => {
    switch (status) {
      case 'active':
        return t('statusActive' as any);
      case 'pending':
        return t('statusPending' as any);
      case 'suspended':
        return t('statusDisabled' as any);
      default:
        return t(status as any);
    }
  };

  const handleFormChange = (field: keyof Omit<Company, 'logo'>, value: string) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formState.name) errors.name = t('required' as any) || 'Required';
    if (!formState.email) errors.email = t('required' as any) || 'Required';
    if (!formState.address) errors.address = t('required' as any) || 'Required';
    if (!formState.sector) errors.sector = t('required' as any) || 'Required';
    if (!formState.representativeName) errors.representativeName = t('required' as any) || 'Required';
    if (!formState.phoneNumber) errors.phoneNumber = t('required' as any) || 'Required';
    if (!formState.status) errors.status = t('required' as any) || 'Required';
    return errors;
  };

  const handleSaveChanges = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }
    if (!editCompany) return;

    const updatedCompany = {
      ...editCompany,
      ...formState
    };

    setCompanies((prev) =>
      prev.map((company) =>
        company.id === editCompany.id ? updatedCompany : company
      )
    );
    closeEditModal();
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-8 pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy dark:text-cream-dark mb-2">
            {t('companies')}
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            View and manage registered companies on the platform.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center bg-white dark:bg-navy-card rounded-xl px-4 py-2.5 border border-gray-200 dark:border-navy-light focus-within:border-gold/50 transition-colors flex-1 sm:w-64">
            <SearchIcon size={18} className="text-gray-400" />
            <input
              type="text"
              placeholder={t('searchPlaceholder')}
              className="bg-transparent border-none outline-none px-3 w-full text-sm text-navy dark:text-cream-dark placeholder-gray-400" />
            
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {statusOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => setFilter(option.value)}
            className={`rounded-2xl px-4 py-2 text-sm font-medium transition-colors ${filter === option.value ? 'bg-navy text-white dark:bg-navy-light dark:text-cream-dark shadow-md' : 'bg-white dark:bg-navy-card text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-navy-light hover:border-gold/30 hover:text-gold'}`}>
            {t(option.label as any)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredCompanies.map((company, index) =>
        <motion.div
          initial={{
            opacity: 0,
            y: 20
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            delay: index * 0.05
          }}
          key={company.id}
          className="bg-white dark:bg-navy-card rounded-2xl p-6 shadow-sm border border-transparent hover:border-gold/30 transition-all duration-300 group flex flex-col">
          
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-xl bg-navy/5 dark:bg-cream/5 flex items-center justify-center text-navy dark:text-cream-dark group-hover:scale-110 transition-transform duration-300">
                <BuildingIcon size={24} />
              </div>
              <button
                type="button"
                onClick={() => toggleDropdown(company.id)}
                className={`p-1.5 text-gray-400 hover:text-navy dark:hover:text-cream-dark rounded-md transition-colors relative ${isRtl ? 'order-first' : 'order-last'}`}>
                <MoreHorizontalIcon size={20} />
                {dropdownOpen === company.id && (
                  <div className={`absolute top-full ${isRtl ? 'right-0' : 'left-0'} mt-2 w-48 bg-white dark:bg-navy-card rounded-xl shadow-lg border border-gray-200 dark:border-navy-light z-10`}>
                    <button
                      type="button"
                      onClick={() => handleAction('view', company)}
                      className="w-full text-left px-4 py-3 text-sm text-navy dark:text-cream-dark hover:bg-gray-50 dark:hover:bg-navy-light/20 transition-colors rounded-t-xl">
                      {t('viewCompanyProfile' as any)}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('edit', company)}
                      className="w-full text-left px-4 py-3 text-sm text-navy dark:text-cream-dark hover:bg-gray-50 dark:hover:bg-navy-light/20 transition-colors rounded-b-xl">
                      {t('editCompany' as any)}
                    </button>
                  </div>
                )}
              </button>
            </div>

            <div className="mb-4 flex-1">
              <h3
              className="text-lg font-bold text-navy dark:text-cream-dark mb-1 truncate"
              title={company.name}>
              
                {company.name}
              </h3>
              <span className="inline-block px-2.5 py-1 bg-gray-100 dark:bg-navy-light/30 text-gray-600 dark:text-gray-300 rounded-md text-xs font-medium capitalize mb-3">
                {t(company.type as any)}
              </span>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <MapPinIcon size={14} />
                  <span className="truncate">{company.location}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <CalendarIcon size={14} />
                  <span>{company.registrationDate}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-navy-light">
              <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(company.status)}`}>
              
                {getStatusLabel(company.status)}
              </span>
              <button
                type="button"
                onClick={() => openCompanyProfile(company)}
                className="text-sm font-medium text-gold hover:text-gold-dark transition-colors">
                {t('viewCompanyProfile' as any)}
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {viewCompany && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeProfileModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl bg-white dark:bg-navy-card border border-gray-200 dark:border-navy-light shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 dark:border-navy-light p-6">
              <div>
                <h2 className="text-2xl font-semibold text-navy dark:text-cream-dark">
                  {viewCompany.name}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {t('viewCompanyProfile' as any)}
                </p>
              </div>
              <button
                type="button"
                onClick={closeProfileModal}
                className="rounded-full p-2 text-gray-400 hover:text-navy dark:hover:text-cream-dark transition-colors">
                <XCircleIcon size={20} />
              </button>
            </div>
            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('name')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {viewCompany.name}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('email')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {viewCompany.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('address')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {viewCompany.address}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('sector')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {viewCompany.sector}
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('status')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {getStatusLabel(viewCompany.status)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('representativeName')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {viewCompany.representativeName}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('phoneNumber')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    {viewCompany.phoneNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                    {t('relatedInfo')}
                  </p>
                  <p className="mt-2 text-sm font-medium text-navy dark:text-cream-dark">
                    Type: {viewCompany.type} · Registered: {viewCompany.registrationDate}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
      {editCompany && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeEditModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl bg-white dark:bg-navy-card border border-gray-200 dark:border-navy-light shadow-2xl overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 dark:border-navy-light p-6">
              <div>
                <h2 className="text-2xl font-semibold text-navy dark:text-cream-dark">
                  {t('editCompany' as any)}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-full p-2 text-gray-400 hover:text-navy dark:hover:text-cream-dark transition-colors">
                <XCircleIcon size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveChanges} className="space-y-6 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('name')}</span>
                  <input
                    value={formState.name}
                    onChange={(event) => handleFormChange('name', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                  {formErrors.name && <p className="text-xs text-red-500">{formErrors.name}</p>}
                </label>
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('email')}</span>
                  <input
                    type="email"
                    value={formState.email}
                    onChange={(event) => handleFormChange('email', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                  {formErrors.email && <p className="text-xs text-red-500">{formErrors.email}</p>}
                </label>
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('address')}</span>
                  <input
                    name="address"
                    value={formState.address}
                    onChange={(event) => handleFormChange('address', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                  {formErrors.address && <p className="text-xs text-red-500">{formErrors.address}</p>}
                </label>
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('sector')}</span>
                  <select
                    name="sector"
                    value={formState.sector}
                    onChange={(event) => handleFormChange('sector', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20">
                    {sectorOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.label as any)}
                      </option>
                    ))}
                    {!sectorOptions.some((option) => option.value === formState.sector) && (
                      <option value={formState.sector}>{formState.sector}</option>
                    )}
                  </select>
                  {formErrors.sector && <p className="text-xs text-red-500">{formErrors.sector}</p>}
                </label>
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('representativeName')}</span>
                  <input
                    value={formState.representativeName}
                    onChange={(event) => handleFormChange('representativeName', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                  {formErrors.representativeName && <p className="text-xs text-red-500">{formErrors.representativeName}</p>}
                </label>
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('phoneNumber')}</span>
                  <input
                    value={formState.phoneNumber}
                    onChange={(event) => handleFormChange('phoneNumber', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
                  />
                  {formErrors.phoneNumber && <p className="text-xs text-red-500">{formErrors.phoneNumber}</p>}
                </label>
                <label className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-medium">{t('status')}</span>
                  <select
                    value={formState.status}
                    onChange={(event) => handleFormChange('status', event.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy dark:border-navy-light dark:bg-navy-card dark:text-cream-dark outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20">
                    {statusOptions
                      .filter((option) => option.value !== 'all')
                      .map((option) => (
                        <option key={option.value} value={option.value}>
                          {t(option.label as any)}
                        </option>
                      ))}
                  </select>
                  {formErrors.status && <p className="text-xs text-red-500">{formErrors.status}</p>}
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-gray-100 dark:border-navy-light">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="rounded-2xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-600 dark:border-navy-light dark:bg-navy-card dark:text-gray-300 hover:bg-gray-50 transition-colors">
                  {t('cancel' as any)}
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-gold px-5 py-3 text-sm font-medium text-white hover:bg-gold-dark transition-colors">
                  {t('saveChanges' as any)}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>);

};