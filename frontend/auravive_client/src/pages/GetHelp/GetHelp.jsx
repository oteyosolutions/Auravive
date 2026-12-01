import React, { useCallback, useEffect, useState } from 'react';
import getHelpService from '../../services/getHelpService';
import {
  LifebuoyIcon,
  PhoneIcon,
  GlobeAltIcon,
  MapPinIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import {
  EMERGENCY,
  CRISIS_HELPLINES,
  PRIMARY_HELPLINES,
  toTel,
} from '../../utils/crisis';

const CATEGORIES = [
  { id: 'disability', label: 'Disability Services', icon: '♿', color: 'bg-blue-100 text-blue-700' },
  { id: 'gbv', label: 'Gender-Based Violence Support', icon: '🛡️', color: 'bg-pink-100 text-pink-700' },
  { id: 'fgm', label: 'Female Genital Mutilation Support', icon: '⚕️', color: 'bg-purple-100 text-purple-700' },
  { id: 'child_protection', label: 'Child Protection Services', icon: '👶', color: 'bg-green-100 text-green-700' },
  { id: 'mental_health', label: 'Mental Health Support', icon: '🧠', color: 'bg-indigo-100 text-indigo-700' },
  { id: 'crisis_intervention', label: 'Crisis Intervention Programs', icon: '🚨', color: 'bg-red-100 text-red-700' },
  { id: 'addiction_recovery', label: 'Addiction Recovery Services', icon: '💪', color: 'bg-orange-100 text-orange-700' },
  { id: 'legal_aid', label: 'Legal Aid', icon: '⚖️', color: 'bg-gray-100 text-gray-700' },
  { id: 'safe_houses', label: 'Safe Houses', icon: '🏠', color: 'bg-yellow-100 text-yellow-700' },
  { id: 'counseling', label: 'Counseling Services', icon: '💬', color: 'bg-teal-100 text-teal-700' },
];

const asList = (data) => {
  const list = data && data.results ? data.results : data;
  return Array.isArray(list) ? list : [];
};

const GetHelp = () => {
  const [services, setServices] = useState([]);
  // Start with the verified Kenyan helplines so help is always visible,
  // even if the directory service is down or slow.
  const [hotlines, setHotlines] = useState(CRISIS_HELPLINES);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedService, setSelectedService] = useState(null);

  // Wait until the person stops typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchServices = useCallback(async () => {
    setRefreshing(true);

    try {
      const response = await getHelpService.getServices({
        category: selectedCategory === 'all' ? undefined : selectedCategory,
        search: debouncedSearch || undefined,
      });

      setServices(asList(response));
      setLoadFailed(false);
    } catch (error) {
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, debouncedSearch]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  // Hotlines from the server replace the built-in list when available.
  useEffect(() => {
    let cancelled = false;

    getHelpService
      .getHotlines()
      .then((response) => {
        const list = asList(response);
        if (!cancelled && list.length > 0) {
          setHotlines(list);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-4 sm:px-0">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Get Help</h1>
        <p className="text-gray-500">Find help and connect with organizations in Kenya</p>
      </div>

      {/* Emergency Banner (always visible, never depends on the server) */}
      <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-2xl p-6 text-white">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <PhoneIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Need immediate help?</h2>
            <p className="text-red-100">
              If you are in danger or thinking about harming yourself, please
              call now. You do not have to face this alone.
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <a
                href={`tel:${EMERGENCY.tel}`}
                className="px-4 py-2 bg-white text-red-600 rounded-lg hover:bg-red-50 transition-colors font-medium text-sm"
              >
                Emergency: {EMERGENCY.display}
              </a>
              {PRIMARY_HELPLINES.map((line) => (
                <a
                  key={line.id}
                  href={`tel:${toTel(line.phone)}`}
                  className="px-4 py-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors text-sm"
                >
                  {line.name}: {line.phone}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hotlines Section */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <PhoneIcon className="w-5 h-5 mr-2 text-indigo-600" />
          Support helplines
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {hotlines.map((hotline) => (
            <div
              key={hotline.id || hotline.name}
              className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors"
            >
              <h3 className="font-medium text-gray-900">{hotline.name}</h3>
              <p className="text-sm text-gray-600">{hotline.description}</p>
              <a
                href={`tel:${toTel(hotline.phone)}`}
                className="mt-2 inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium"
              >
                <PhoneIcon className="w-4 h-4 mr-1" />
                {hotline.phone}
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <label htmlFor="help-search" className="sr-only">
          Search for services
        </label>
        <input
          id="help-search"
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search for services, organizations, or keywords..."
          className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
        <MagnifyingGlassIcon className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
        {searchTerm && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setSearchTerm('')}
            className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            selectedCategory === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All Services
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={selectedCategory === cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1 ${
              selectedCategory === cat.id
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <span aria-hidden="true">{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Services Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16" role="status">
          <ArrowPathIcon className="w-10 h-10 text-indigo-600 animate-spin" />
          <span className="sr-only">Loading services</span>
        </div>
      ) : loadFailed ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <LifebuoyIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            The service directory is unavailable right now
          </h3>
          <p className="text-gray-500 mb-4">
            The helplines above are always available. You can also try again.
          </p>
          <button
            type="button"
            onClick={fetchServices}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Try again
          </button>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-opacity ${
            refreshing ? 'opacity-60' : 'opacity-100'
          }`}
        >
          {services.length === 0 ? (
            <div className="col-span-full text-center py-12 bg-white rounded-xl border border-gray-200">
              <LifebuoyIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No services found</h3>
              <p className="text-gray-500">Try adjusting your search or filters</p>
            </div>
          ) : (
            services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onClick={() => setSelectedService(service)}
              />
            ))
          )}
        </div>
      )}

      {/* Service Detail Modal */}
      {selectedService && (
        <ServiceDetail
          service={selectedService}
          onClose={() => setSelectedService(null)}
        />
      )}
    </div>
  );
};

export default GetHelp;

// Service Card Component
const ServiceCard = ({ service, onClick }) => {
  const category = CATEGORIES.find((c) => c.id === service.category);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div
            className={`w-12 h-12 rounded-full ${category?.color || 'bg-gray-100 text-gray-700'} flex items-center justify-center text-2xl`}
            aria-hidden="true"
          >
            {category?.icon || '🤝'}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{service.name}</h3>
            <p className="text-sm text-gray-500">{service.category_name}</p>
          </div>
        </div>
        {service.verified && (
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
            Verified
          </span>
        )}
      </div>

      <p className="text-sm text-gray-600 line-clamp-2">{service.description}</p>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <MapPinIcon className="w-4 h-4" />
          <span>{service.location || 'Multiple locations'}</span>
        </div>
        {service.phone && (
          <a
            href={`tel:${toTel(service.phone)}`}
            aria-label={`Call ${service.name}`}
            className="text-indigo-600 hover:text-indigo-700"
            onClick={(e) => e.stopPropagation()}
          >
            <PhoneIcon className="w-5 h-5" />
          </a>
        )}
      </div>
    </div>
  );
};

// Service Detail Modal
const ServiceDetail = ({ service, onClose }) => {
  const category = CATEGORIES.find((c) => c.id === service.category);

  // Close with the Escape key.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={service.name}
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div
                className={`w-14 h-14 rounded-full ${category?.color || 'bg-gray-100 text-gray-700'} flex items-center justify-center text-3xl`}
                aria-hidden="true"
              >
                {category?.icon || '🤝'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{service.name}</h2>
                <p className="text-gray-500">{service.category_name}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <XMarkIcon className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <h3 className="font-medium text-gray-900">About</h3>
              <p className="text-gray-600 leading-relaxed">{service.description}</p>
            </div>

            {service.address && (
              <div>
                <h3 className="font-medium text-gray-900">📍 Address</h3>
                <p className="text-gray-600">{service.address}</p>
              </div>
            )}

            {service.website && (
              <div>
                <h3 className="font-medium text-gray-900">🌐 Website</h3>
                <a
                  href={service.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 hover:text-indigo-700"
                >
                  {service.website}
                </a>
              </div>
            )}

            {service.phone && (
              <div>
                <h3 className="font-medium text-gray-900">📞 Phone</h3>
                <a
                  href={`tel:${toTel(service.phone)}`}
                  className="text-indigo-600 hover:text-indigo-700"
                >
                  {service.phone}
                </a>
              </div>
            )}

            {service.email && (
              <div>
                <h3 className="font-medium text-gray-900">📧 Email</h3>
                <a
                  href={`mailto:${service.email}`}
                  className="text-indigo-600 hover:text-indigo-700"
                >
                  {service.email}
                </a>
              </div>
            )}

            {service.hours && (
              <div>
                <h3 className="font-medium text-gray-900">🕐 Hours</h3>
                <p className="text-gray-600">{service.hours}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
              {service.phone && (
                <a
                  href={`tel:${toTel(service.phone)}`}
                  className="flex-1 text-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  <PhoneIcon className="w-4 h-4 inline mr-2" />
                  Call Now
                </a>
              )}
              {service.website && (
                <a
                  href={service.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <GlobeAltIcon className="w-4 h-4 inline mr-2" />
                  Visit Website
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};