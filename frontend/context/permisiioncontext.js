'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import api from '../lib/api';
import {
  PERMISSION_STRUCTURE,
  DEFAULT_PERMISSION_CONFIG,
  getServiceByKey,
  getCategoryByServiceKey,
} from '../lib/permissionConfig';

const PermissionContext = createContext(null);


export const usePermission = () => {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermission must be used within a PermissionProvider');
  }
  return context;
};

export const PermissionProvider = ({ children }) => {
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSION_CONFIG);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [churchCoreFeatures, setChurchCoreFeatures] = useState(null);

  useEffect(() => {
    const userData = typeof window !== 'undefined' ? JSON.parse(Cookies.get('user') || '{}') : {};
    setUser(userData);
    if (userData?.churchId) {
      fetchPermissions(userData.churchId);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchPermissions = async (churchId) => {
    try {
      const res = await api.get(`/church-config/${churchId}`);
      const config = res.data || {};
      
      setChurchCoreFeatures(config.settings?.coreFeatures || null);

      // Transform the existing config to new permission structure
      const transformedPermissions = {
        headings: {
          coreFeatures: { enabled: config.settings?.coreFeatures?.dashboard ?? true },
          prayers: { enabled: hasEnabledServices(config.services, 'prayers') },
          church: { enabled: hasEnabledServices(config.services, 'church') },
          ministries: { enabled: hasEnabledServices(config.services, 'ministries') },
          visiting: { enabled: hasEnabledServices(config.services, 'visiting') },
          stocks: { enabled: hasEnabledServices(config.services, 'stocks') },
        },
        services: {},
        actions: {},
      };

      // Map services
      if (config.services) {
        config.services.forEach(service => {
          if (service.enabled) {
            transformedPermissions.services[service.key] = { enabled: true };
            transformedPermissions.actions[service.key] = service.actions || ['view', 'create', 'edit', 'delete'];
          }
        });
      }

      setPermissions(transformedPermissions);
    } catch (error) {
      console.error('Failed to fetch permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const hasEnabledServices = (services, category) => {
    if (!services) return false;
    const categoryData = PERMISSION_STRUCTURE[category];
    if (!categoryData) return false;

    return services.some(s =>
      categoryData.services[s.key] && s.enabled
    );
  };

  const isServiceEnabledInConfig = (services, serviceKey) => {
    if (!services) return false;
    const service = services.find(s => s.key === serviceKey);
    return service?.enabled ?? false;
  };

  // Check if a heading is enabled
  const isHeadingEnabled = (headingId) => {
    return permissions.headings?.[headingId]?.enabled ?? false;
  };

  // Check if a service is enabled
  const isServiceEnabled = (serviceKey) => {
    return permissions.services?.[serviceKey]?.enabled ?? false;
  };

  // Check if a specific action is allowed for a service
  const isActionAllowed = (serviceKey, action) => {
    const serviceActions = permissions.actions?.[serviceKey];
    if (!serviceActions) return false;
    return serviceActions.includes(action);
  };

  // Get all enabled headings
  const getEnabledHeadings = () => {
    return Object.entries(permissions.headings || {})
      .filter(([_, config]) => config.enabled)
      .map(([id, _]) => id);
  };

  // Get all enabled services for a heading
  const getEnabledServicesForHeading = (headingId) => {
    const category = PERMISSION_STRUCTURE[headingId];
    if (!category) return [];

    return Object.entries(category.services)
      .filter(([serviceKey, _]) => isServiceEnabled(serviceKey))
      .map(([serviceKey, service]) => ({ ...service, key: serviceKey }));
  };

  // Get all enabled services across all headings
  const getAllEnabledServices = () => {
    const enabledServices = {};
    Object.entries(PERMISSION_STRUCTURE).forEach(([headingId, category]) => {
      if (isHeadingEnabled(headingId)) {
        Object.entries(category.services).forEach(([serviceKey, service]) => {
          if (isServiceEnabled(serviceKey)) {
            enabledServices[serviceKey] = {
              ...service,
              headingId,
              headingLabel: category.label,
              headingIcon: category.icon,
            };
          }
        });
      }
    });
    return enabledServices;
  };

  // Check if user has any services enabled
  const hasAnyServices = () => {
    return Object.keys(permissions.services || {}).length > 0;
  };

  const value = {
    permissions,
    loading,
    user,
    churchCoreFeatures,
    isHeadingEnabled,
    isServiceEnabled,
    isActionAllowed,
    getEnabledHeadings,
    getEnabledServicesForHeading,
    getAllEnabledServices,
    hasAnyServices,
    refreshPermissions: () => user?.churchId && fetchPermissions(user.churchId),
  };

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
};