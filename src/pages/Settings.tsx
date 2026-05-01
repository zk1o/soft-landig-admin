import React from 'react';
import { useAppContext } from '../context/AppContext';
import {
  UserIcon,
  GlobeIcon,
  MoonIcon,
  SunIcon,
  BellIcon,
  ShieldIcon,
  LogOutIcon,
  KeyIcon } from
'lucide-react';
import { motion } from 'framer-motion';
export const Settings: React.FC = () => {
  const { t, language, theme, toggleLanguage, toggleTheme } = useAppContext();
  const isRtl = language === 'ar';
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-8">
      <div>
        <h1 className="text-3xl font-bold text-navy dark:text-cream-dark mb-2">
          {t('settings')}
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Manage your account preferences and system configuration.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Profile Settings */}
        <motion.div
          initial={{
            opacity: 0,
            y: 20
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          className="bg-white dark:bg-navy-card rounded-2xl shadow-sm overflow-hidden">
          
          <div className="p-6 border-b border-gray-100 dark:border-navy-light flex items-center gap-3 bg-gray-50/50 dark:bg-navy-light/10">
            <div className="w-10 h-10 rounded-xl bg-navy/5 dark:bg-cream/5 flex items-center justify-center text-navy dark:text-cream-dark">
              <UserIcon size={20} />
            </div>
            <h2 className="text-xl font-bold text-navy dark:text-cream-dark">
              {t('profileSettings')}
            </h2>
          </div>

          <div className="p-6 space-y-6">
            <div className="flex items-center gap-6 mb-2">
              <div className="w-20 h-20 rounded-full bg-gold/20 flex items-center justify-center text-gold font-bold text-2xl border-2 border-gold/30">
                A
              </div>
              <button className="px-4 py-2 text-sm font-medium text-navy dark:text-cream-dark bg-gray-100 dark:bg-navy-light rounded-xl hover:bg-gray-200 dark:hover:bg-navy-light/80 transition-colors">
                Change Avatar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {t('name')}
                </label>
                <input
                  type="text"
                  defaultValue="Admin User"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-navy-light bg-transparent text-navy dark:text-cream-dark focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors" />
                
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {t('email')}
                </label>
                <input
                  type="email"
                  defaultValue="admin@softlanding.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-navy-light bg-transparent text-navy dark:text-cream-dark focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors" />
                
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {t('phoneNumber')}
                </label>
                <input
                  type="tel"
                  defaultValue="+971 50 123 4567"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-navy-light bg-transparent text-navy dark:text-cream-dark focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition-colors" />
                
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button className="px-6 py-2.5 bg-gold hover:bg-gold-dark text-white rounded-xl shadow-md hover:shadow-lg transition-all duration-200 font-medium">
                {t('save')}
              </button>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Language Settings */}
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
              delay: 0.1
            }}
            className="bg-white dark:bg-navy-card rounded-2xl shadow-sm overflow-hidden">
            
            <div className="p-6 border-b border-gray-100 dark:border-navy-light flex items-center gap-3 bg-gray-50/50 dark:bg-navy-light/10">
              <div className="w-10 h-10 rounded-xl bg-navy/5 dark:bg-cream/5 flex items-center justify-center text-navy dark:text-cream-dark">
                <GlobeIcon size={20} />
              </div>
              <h2 className="text-xl font-bold text-navy dark:text-cream-dark">
                {t('languageSettings')}
              </h2>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-navy-light">
                <div>
                  <p className="font-semibold text-navy dark:text-cream-dark">
                    English (LTR)
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Default system language
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="language"
                    className="sr-only peer"
                    checked={language === 'en'}
                    onChange={toggleLanguage} />
                  
                  <div className="w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600 peer-checked:border-gold peer-checked:bg-gold flex items-center justify-center">
                    {language === 'en' &&
                    <div className="w-2 h-2 rounded-full bg-white"></div>
                    }
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-navy-light mt-4">
                <div>
                  <p className="font-semibold text-navy dark:text-cream-dark">
                    العربية (RTL)
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    اللغة العربية للنظام
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="language"
                    className="sr-only peer"
                    checked={language === 'ar'}
                    onChange={toggleLanguage} />
                  
                  <div className="w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600 peer-checked:border-gold peer-checked:bg-gold flex items-center justify-center">
                    {language === 'ar' &&
                    <div className="w-2 h-2 rounded-full bg-white"></div>
                    }
                  </div>
                </label>
              </div>
            </div>
          </motion.div>

          {/* Theme Settings */}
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
              delay: 0.2
            }}
            className="bg-white dark:bg-navy-card rounded-2xl shadow-sm overflow-hidden">
            
            <div className="p-6 border-b border-gray-100 dark:border-navy-light flex items-center gap-3 bg-gray-50/50 dark:bg-navy-light/10">
              <div className="w-10 h-10 rounded-xl bg-navy/5 dark:bg-cream/5 flex items-center justify-center text-navy dark:text-cream-dark">
                {theme === 'light' ?
                <SunIcon size={20} /> :

                <MoonIcon size={20} />
                }
              </div>
              <h2 className="text-xl font-bold text-navy dark:text-cream-dark">
                {t('themeSettings')}
              </h2>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-navy-light">
                <div className="flex items-center gap-3">
                  <SunIcon
                    size={20}
                    className="text-gray-500 dark:text-gray-400" />
                  
                  <div>
                    <p className="font-semibold text-navy dark:text-cream-dark">
                      {t('lightMode')}
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="theme"
                    className="sr-only peer"
                    checked={theme === 'light'}
                    onChange={toggleTheme} />
                  
                  <div className="w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600 peer-checked:border-gold peer-checked:bg-gold flex items-center justify-center">
                    {theme === 'light' &&
                    <div className="w-2 h-2 rounded-full bg-white"></div>
                    }
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-navy-light mt-4">
                <div className="flex items-center gap-3">
                  <MoonIcon
                    size={20}
                    className="text-gray-500 dark:text-gray-400" />
                  
                  <div>
                    <p className="font-semibold text-navy dark:text-cream-dark">
                      {t('darkMode')}
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="theme"
                    className="sr-only peer"
                    checked={theme === 'dark'}
                    onChange={toggleTheme} />
                  
                  <div className="w-6 h-6 rounded-full border-2 border-gray-300 dark:border-gray-600 peer-checked:border-gold peer-checked:bg-gold flex items-center justify-center">
                    {theme === 'dark' &&
                    <div className="w-2 h-2 rounded-full bg-white"></div>
                    }
                  </div>
                </label>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Notifications & Security */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Notification Settings */}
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
              delay: 0.3
            }}
            className="bg-white dark:bg-navy-card rounded-2xl shadow-sm overflow-hidden">
            
            <div className="p-6 border-b border-gray-100 dark:border-navy-light flex items-center gap-3 bg-gray-50/50 dark:bg-navy-light/10">
              <div className="w-10 h-10 rounded-xl bg-navy/5 dark:bg-cream/5 flex items-center justify-center text-navy dark:text-cream-dark">
                <BellIcon size={20} />
              </div>
              <h2 className="text-xl font-bold text-navy dark:text-cream-dark">
                {t('notificationSettings')}
              </h2>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-navy dark:text-cream-dark">
                    {t('requestsNotifications')}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Get notified when a new request is submitted
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    defaultChecked />
                  
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-gold"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-navy dark:text-cream-dark">
                    {t('systemNotifications')}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Updates, maintenance, and alerts
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    defaultChecked />
                  
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-gold"></div>
                </label>
              </div>
            </div>
          </motion.div>

          {/* Security */}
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
              delay: 0.4
            }}
            className="bg-white dark:bg-navy-card rounded-2xl shadow-sm overflow-hidden">
            
            <div className="p-6 border-b border-gray-100 dark:border-navy-light flex items-center gap-3 bg-gray-50/50 dark:bg-navy-light/10">
              <div className="w-10 h-10 rounded-xl bg-navy/5 dark:bg-cream/5 flex items-center justify-center text-navy dark:text-cream-dark">
                <ShieldIcon size={20} />
              </div>
              <h2 className="text-xl font-bold text-navy dark:text-cream-dark">
                {t('security')}
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <button className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-navy-light hover:border-gold/50 dark:hover:border-gold/50 transition-colors group">
                <div className="flex items-center gap-3">
                  <KeyIcon
                    size={20}
                    className="text-gray-400 group-hover:text-gold transition-colors" />
                  
                  <span className="font-semibold text-navy dark:text-cream-dark">
                    {t('changePassword')}
                  </span>
                </div>
              </button>

              <button className="w-full flex items-center justify-between p-4 rounded-xl border border-red-200 dark:border-red-900/30 bg-red-50/50 dark:bg-red-900/10 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors group">
                <div className="flex items-center gap-3">
                  <LogOutIcon size={20} className="text-red-500" />
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    {t('logoutAllDevices')}
                  </span>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>);

};