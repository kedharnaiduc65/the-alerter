/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { AndroidStatusBar } from './components/AndroidStatusBar';
import { BottomNav, MainMobileTab } from './components/BottomNav';
import { DrawerMenu } from './components/DrawerMenu';
import { NotificationHistorySheet } from './components/NotificationHistorySheet';
import { AddReportBottomSheet } from './components/AddReportBottomSheet';
import { ArchitectureModal } from './components/ArchitectureModal';
import { FirstLaunchPermissionsModal } from './components/FirstLaunchPermissionsModal';
import { HomeScreen } from './screens/HomeScreen';
import { AlertsScreen } from './screens/AlertsScreen';
import { ClimateAlertsScreen } from './screens/ClimateAlertsScreen';
import { LocationScreen } from './screens/LocationScreen';
import { AssistantScreen } from './screens/AssistantScreen';
import { CommunicationScreen } from './screens/CommunicationScreen';
import { EmergencyInfoScreen } from './screens/EmergencyInfoScreen';
import { ProfileSettingsScreen } from './screens/ProfileSettingsScreen';
import {
  Language,
  LocationData,
  DisasterAlert,
  AppNotification,
  WeatherData,
} from './types/disaster';
import { INITIAL_ALERTS } from './data/disasterData';
import { StorageService } from './services/storage';
import { LocationService, LocationAcquisitionProgress } from './services/locationService';
import { WeatherService } from './services/weatherService';
import { AlertEngineService } from './services/alertEngineService';
import { indexedDbService } from './services/indexedDbService';
import { audioAlertService } from './services/audioAlert';
import { connectivityService, ConnectivitySnapshot } from './services/connectivityService';
import { PermissionService, AppPermissionSnapshot } from './services/permissionService';
import { ChevronLeft, Smartphone, Minimize2, Maximize2 } from 'lucide-react';

export default function App() {
  // 1. Language & Storage
  const [currentLang, setCurrentLang] = useState<Language>(() =>
    StorageService.getLanguage()
  );
  const [location, setLocation] = useState<LocationData>(() =>
    StorageService.getLocation()
  );

  // 2. Weather State (Offline-first: initialise from local cache)
  const [weather, setWeather] = useState<WeatherData | null>(() =>
    StorageService.getCachedWeather()
  );
  const [isWeatherLoading, setIsWeatherLoading] = useState<boolean>(false);
  const [isLocationLoading, setIsLocationLoading] = useState<boolean>(false);
  const [locationProgress, setLocationProgress] = useState<LocationAcquisitionProgress | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationErrorCanOpenSettings, setLocationErrorCanOpenSettings] = useState<boolean>(false);

  // 3. Alerts & Community Reports (Deduplicated)
  const [alerts, setAlerts] = useState<DisasterAlert[]>(() => {
    const community = StorageService.getCommunityReports();
    return AlertEngineService.deduplicateAlerts(community, INITIAL_ALERTS);
  });

  const [savedAlertIds, setSavedAlertIds] = useState<string[]>(() =>
    StorageService.getSavedAlertIds()
  );

  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    StorageService.getNotifications()
  );

  // 4. Navigation State
  const [activeTab, setActiveTab] = useState<MainMobileTab>('home');
  const [activeSubScreen, setActiveSubScreen] = useState<
    'none' | 'climate' | 'alerts' | 'location' | 'emergency-info' | 'assistant'
  >('none');
  const [selectedAlert, setSelectedAlert] = useState<DisasterAlert | null>(null);

  // 5. Drawers & Modals
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isAddReportOpen, setIsAddReportOpen] = useState(false);
  const [isArchitectureOpen, setIsArchitectureOpen] = useState(false);

  // 6. Viewport framing mode (Phone frame vs Responsive layout)
  const [isPhoneFrameMode, setIsPhoneFrameMode] = useState(false);
  const [isChatExpanded, setIsChatExpanded] = useState<boolean>(true);

  // 7. Real Connectivity & API Reachability State
  const [connectivity, setConnectivity] = useState<ConnectivitySnapshot>(() =>
    connectivityService.getSnapshot()
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    connectivityService.getSnapshot().isUsableConnection
  );
  const [isSimulatedOffline, setIsSimulatedOffline] = useState<boolean>(() =>
    StorageService.isSimulatedOffline()
  );

  // 8. Live Android / Web Runtime Permission Snapshot
  const [permissionSnapshot, setPermissionSnapshot] = useState<AppPermissionSnapshot>(() =>
    PermissionService.getSnapshot()
  );

  useEffect(() => {
    const unsubscribe = PermissionService.subscribe((next) => {
      setPermissionSnapshot(next);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Weather fetch logic
  const fetchWeatherForCoords = useCallback(
    async (lat: number, lng: number, forceRefresh: boolean = false) => {
      setIsWeatherLoading(true);
      const result = await WeatherService.getWeatherForCoordinates(lat, lng, forceRefresh);
      setWeather(result.data);
      setIsWeatherLoading(false);
    },
    []
  );

  // Fetch initial fresh weather on startup and auto-lock GPS if permission is already granted
  useEffect(() => {
    fetchWeatherForCoords(location.coordinates.latitude, location.coordinates.longitude, false);

    // If user didn't manually pin a district and permission is already granted, acquire live GPS right away
    if (location.mode !== 'manual') {
      LocationService.queryPermissionStatus()
        .then(async (perm) => {
          if (perm === 'granted') {
            setIsLocationLoading(true);
            const fixResult = await LocationService.acquireLiveFix((prog) => {
              setLocationProgress(prog);
            });
            setIsLocationLoading(false);
            setLocationProgress(null);

            if (fixResult.success && fixResult.location) {
              setLocation(fixResult.location);
              StorageService.setLocation(fixResult.location);
              await fetchWeatherForCoords(
                fixResult.location.coordinates.latitude,
                fixResult.location.coordinates.longitude,
                true
              );
            }
          }
        })
        .catch(() => {});
    }

    // Asynchronously reconcile any reports in IndexedDB
    indexedDbService.getCommunityReports().then((stored) => {
      if (stored && stored.length > 0) {
        setAlerts((prev) => AlertEngineService.deduplicateAlerts(stored, prev));
      }
    }).catch(() => {});
  }, []);

  // Listen to genuine real-time connectivity changes without requiring app restart
  useEffect(() => {
    const unsubscribe = connectivityService.subscribe((snapshot) => {
      setConnectivity(snapshot);
      setIsOnline(snapshot.isUsableConnection);
      setIsSimulatedOffline(snapshot.isSimulatedOffline);

      if (snapshot.isUsableConnection) {
        // Automatically refresh weather when real network connection is restored
        fetchWeatherForCoords(location.coordinates.latitude, location.coordinates.longitude, true);
      } else {
        // Fallback to cache immediately
        const cached = StorageService.getCachedWeather(
          location.coordinates.latitude,
          location.coordinates.longitude
        );
        if (cached) {
          setWeather({ ...cached, dataState: 'CACHED' });
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [location.coordinates, fetchWeatherForCoords]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Handlers
  const handleLanguageChange = (lang: Language) => {
    setCurrentLang(lang);
    StorageService.setLanguage(lang);
  };

  const handleLocationUpdate = (newLoc: LocationData) => {
    setLocation(newLoc);
    StorageService.setLocation(newLoc);
    setLocationError(null);
    // Automatically trigger fresh weather fetch for the new coordinates
    fetchWeatherForCoords(newLoc.coordinates.latitude, newLoc.coordinates.longitude, true);
  };

  const handleAcquireGps = async () => {
    setIsLocationLoading(true);
    setLocationError(null);
    setLocationErrorCanOpenSettings(false);
    setLocationProgress(null);
    const fixResult = await LocationService.acquireLiveFix((prog) => {
      setLocationProgress(prog);
    });
    setIsLocationLoading(false);
    setLocationProgress(null);

    if (fixResult.success && fixResult.location) {
      setLocation(fixResult.location);
      StorageService.setLocation(fixResult.location);
      await fetchWeatherForCoords(
        fixResult.location.coordinates.latitude,
        fixResult.location.coordinates.longitude,
        true
      );
    } else if (fixResult.error) {
      setLocationError(`${fixResult.error.message} ${fixResult.error.details}`);
      setLocationErrorCanOpenSettings(!!fixResult.error.canOpenSettings);
    }
  };

  const handleRefreshAll = async () => {
    setIsLocationLoading(true);
    setLocationError(null);
    setLocationErrorCanOpenSettings(false);
    setLocationProgress(null);

    // Active refresh: Attempt real hardware GPS satellite / network fix
    const fixResult = await LocationService.acquireLiveFix((prog) => {
      setLocationProgress(prog);
    });
    setIsLocationLoading(false);
    setLocationProgress(null);

    if (fixResult.success && fixResult.location) {
      setLocation(fixResult.location);
      StorageService.setLocation(fixResult.location);
      await fetchWeatherForCoords(
        fixResult.location.coordinates.latitude,
        fixResult.location.coordinates.longitude,
        true
      );
      return;
    }

    if (fixResult.error) {
      setLocationError(`${fixResult.error.message} ${fixResult.error.details}`);
      setLocationErrorCanOpenSettings(!!fixResult.error.canOpenSettings);
    }

    // Still refresh weather observations for current coordinates
    await fetchWeatherForCoords(
      location.coordinates.latitude,
      location.coordinates.longitude,
      true
    );
  };

  const handleToggleSaveAlert = (id: string) => {
    const updated = StorageService.toggleSaveAlert(id);
    setSavedAlertIds(updated);
  };

  const handleSaveCommunityReport = (report: DisasterAlert) => {
    const updatedReports = StorageService.saveCommunityReport(report);
    setAlerts(AlertEngineService.deduplicateAlerts(updatedReports, INITIAL_ALERTS));

    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: `Community Report Saved: ${report.hazard.toUpperCase()}`,
      message: `${report.locationName}: ${report.headline}`,
      timestamp: 'Just now',
      severity: report.severity,
      read: false,
      alertId: report.id,
    };
    setNotifications([newNotif, ...notifications]);
  };

  const handleMarkNotificationAsRead = (id: string) => {
    const updated = StorageService.markNotificationAsRead(id);
    setNotifications(updated);
  };

  const handleSelectAlert = (alert: DisasterAlert) => {
    setSelectedAlert(alert);
    setActiveSubScreen('alerts');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAlertById = useCallback(
    (alertId: string) => {
      const found = alerts.find((a) => a.id === alertId);
      if (found) {
        handleSelectAlert(found);
      }
    },
    [alerts]
  );

  // Route taps on native Android emergency alert notifications directly to the matching alert
  useEffect(() => {
    PermissionService.registerNotificationTapHandler((alertId) => {
      handleSelectAlertById(alertId);
    });
    return () => {
      PermissionService.registerNotificationTapHandler(null);
    };
  }, [handleSelectAlertById]);

  const handleDrawerNavigate = (destination: string) => {
    switch (destination) {
      case 'home':
        setActiveSubScreen('none');
        setActiveTab('home');
        break;
      case 'alerts':
        setActiveSubScreen('alerts');
        break;
      case 'climate':
        setActiveSubScreen('climate');
        break;
      case 'communication':
        setActiveSubScreen('none');
        setActiveTab('communication');
        break;
      case 'emergency':
        setActiveSubScreen('emergency-info');
        break;
      case 'assistant':
        setActiveSubScreen('assistant');
        break;
      case 'profile':
        setActiveSubScreen('none');
        setActiveTab('profile');
        break;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDataReset = () => {
    setCurrentLang('en');
    const defaultLoc = StorageService.getLocation();
    setLocation(defaultLoc);
    setAlerts(INITIAL_ALERTS);
    setSavedAlertIds(StorageService.getSavedAlertIds());
    setNotifications(StorageService.getNotifications());
    setActiveTab('home');
    setActiveSubScreen('none');
    fetchWeatherForCoords(defaultLoc.coordinates.latitude, defaultLoc.coordinates.longitude, true);
  };

  const isAssistantActive =
    activeSubScreen === 'assistant' || (activeSubScreen === 'none' && activeTab === 'assistant');
  const isCommunicationActive =
    activeSubScreen === 'none' && activeTab === 'communication';

  const shouldBeSpacious = (isAssistantActive || isCommunicationActive) && isChatExpanded;

  return (
    <div className="min-h-screen bg-[#eaf3f8] flex flex-col items-center justify-start antialiased text-slate-800">
      {/* Device Viewport Frame Container */}
      <div
        className={`w-full flex flex-col bg-[#e6f4fa] relative transition-all duration-300 ${
          shouldBeSpacious
            ? 'max-w-5xl my-0 sm:my-2 shadow-xl sm:rounded-3xl sm:border sm:border-sky-200 h-[100dvh] sm:h-[calc(100dvh-1rem)] overflow-hidden'
            : isPhoneFrameMode
            ? 'max-w-[420px] my-4 shadow-2xl rounded-[40px] border-[10px] border-slate-900 overflow-hidden min-h-screen'
            : isAssistantActive
            ? 'max-w-md my-0 sm:my-2 shadow-xl sm:rounded-3xl sm:border sm:border-sky-200 h-[100dvh] overflow-hidden'
            : 'max-w-md shadow-lg sm:rounded-3xl sm:my-3 sm:border sm:border-sky-200 overflow-hidden min-h-screen'
        }`}
      >
        {/* Android Safe Area Status Bar */}
        <AndroidStatusBar />

        {/* Viewport Frame Mode Toggle (Upper Utility Strip) */}
        <div className="px-4 py-1 flex items-center justify-between text-[10px] text-slate-600 bg-white/40 border-b border-sky-100/70">
          <div className="flex items-center gap-1.5 font-bold tracking-tight">
            <span
              className={`w-2 h-2 rounded-full ${
                connectivity.isUsableConnection ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
            />
            <span className="text-slate-800">
              {connectivity.isUsableConnection ? 'Online' : 'Offline Mode'}
            </span>
            <span className="text-slate-300">·</span>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                weather?.dataState === 'OBSERVED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : weather?.dataState === 'CACHED'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {weather?.dataState === 'OBSERVED'
                ? 'Weather: Live'
                : weather?.dataState === 'CACHED'
                ? 'Weather: Cached'
                : 'Weather: Offline'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {(isAssistantActive || isCommunicationActive) && (
              <button
                onClick={() => {
                  if (!isChatExpanded) {
                    setIsChatExpanded(true);
                    setIsPhoneFrameMode(false);
                  } else {
                    setIsChatExpanded(false);
                  }
                }}
                className="flex items-center gap-1 text-blue-700 font-bold hover:text-blue-900 p-0.5"
                title="Toggle wide comfortable full space view"
              >
                {isChatExpanded ? (
                  <>
                    <Minimize2 className="w-3 h-3" />
                    <span>Phone Width</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3 h-3" />
                    <span>Full Space</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => {
                if (!isPhoneFrameMode) {
                  setIsPhoneFrameMode(true);
                  setIsChatExpanded(false);
                } else {
                  setIsPhoneFrameMode(false);
                  setIsChatExpanded(true);
                }
              }}
              className="flex items-center gap-1 hover:text-blue-700 font-semibold p-1"
              title="Toggle between phone frame and responsive layout"
            >
              {isPhoneFrameMode ? (
                <>
                  <Minimize2 className="w-3 h-3" />
                  <span>Responsive View</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3 h-3" />
                  <span>Phone Frame</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-Screen Back Navigation Header */}
        {activeSubScreen !== 'none' && (
          <div className="px-4 py-2.5 bg-white/95 border-b border-sky-200/80 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
            <button
              onClick={() => setActiveSubScreen('none')}
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 py-1 px-2 rounded-lg hover:bg-sky-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Back to Home</span>
            </button>
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
              {activeSubScreen === 'climate' && 'Climate Alerts'}
              {activeSubScreen === 'alerts' && 'Disaster Alerts'}
              {activeSubScreen === 'location' && 'Location Settings'}
              {activeSubScreen === 'emergency-info' && 'Emergency Info'}
              {activeSubScreen === 'assistant' && 'Disaster Assistant'}
            </span>
          </div>
        )}

        {/* Screen Routing */}
        <main
          className={`flex-1 min-h-0 overflow-x-hidden ${
            isAssistantActive
              ? 'px-2 sm:px-4 pt-1 pb-20 flex flex-col min-h-0 overflow-hidden h-full'
              : 'px-3 sm:px-4 pt-2 pb-24'
          }`}
        >
          {activeSubScreen === 'climate' && (
            <ClimateAlertsScreen
              currentLang={currentLang}
              alerts={alerts}
              savedAlertIds={savedAlertIds}
              onToggleSaveAlert={handleToggleSaveAlert}
              onSelectAlert={handleSelectAlert}
            />
          )}

          {activeSubScreen === 'alerts' && (
            <AlertsScreen
              currentLang={currentLang}
              alerts={alerts}
              savedAlertIds={savedAlertIds}
              onToggleSaveAlert={handleToggleSaveAlert}
              selectedAlertFromHome={selectedAlert}
              onClearSelectedAlert={() => setSelectedAlert(null)}
            />
          )}

          {activeSubScreen === 'location' && (
            <LocationScreen
              currentLang={currentLang}
              location={location}
              onUpdateLocation={handleLocationUpdate}
              onBack={() => setActiveSubScreen('none')}
            />
          )}

          {activeSubScreen === 'emergency-info' && (
            <EmergencyInfoScreen currentLang={currentLang} />
          )}

          {activeSubScreen === 'assistant' && (
            <AssistantScreen
              currentLang={currentLang}
              onLanguageChange={handleLanguageChange}
              isExpanded={isChatExpanded}
              onToggleExpand={() => {
                if (!isChatExpanded) {
                  setIsChatExpanded(true);
                  setIsPhoneFrameMode(false);
                } else {
                  setIsChatExpanded(false);
                }
              }}
              onNavigateToTab={(tab) => {
                setActiveSubScreen('none');
                setActiveTab(tab);
              }}
            />
          )}

          {activeSubScreen === 'none' && (
            <>
              {activeTab === 'home' && (
                <HomeScreen
                  currentLang={currentLang}
                  location={location}
                  weather={weather}
                  isWeatherLoading={isWeatherLoading}
                  isLocationLoading={isLocationLoading}
                  isOnline={isOnline}
                  isSimulatedOffline={isSimulatedOffline}
                  alerts={alerts}
                  savedAlertIds={savedAlertIds}
                  unreadNotificationCount={unreadCount}
                  locationError={locationError}
                  locationErrorCanOpenSettings={locationErrorCanOpenSettings}
                  locationProgress={locationProgress}
                  onAcquireGps={handleAcquireGps}
                  onRefreshAll={handleRefreshAll}
                  onOpenDrawer={() => setIsDrawerOpen(true)}
                  onOpenNotifications={() => setIsNotificationsOpen(true)}
                  onOpenAddReport={() => setIsAddReportOpen(true)}
                  onNavigateToLocation={() => setActiveSubScreen('location')}
                  onNavigateToTab={(tab) => {
                    setActiveSubScreen('none');
                    setActiveTab(tab);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onNavigateToClimateAlerts={() => setActiveSubScreen('climate')}
                  onNavigateToEmergencyInfo={() => setActiveSubScreen('emergency-info')}
                  onNavigateToAssistant={() => {
                    setActiveSubScreen('none');
                    setActiveTab('assistant');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onSelectAlert={handleSelectAlert}
                />
              )}

              {activeTab === 'alerts' && (
                <AlertsScreen
                  currentLang={currentLang}
                  alerts={alerts}
                  savedAlertIds={savedAlertIds}
                  onToggleSaveAlert={handleToggleSaveAlert}
                  selectedAlertFromHome={selectedAlert}
                  onClearSelectedAlert={() => setSelectedAlert(null)}
                />
              )}

              {activeTab === 'assistant' && (
                <AssistantScreen
                  currentLang={currentLang}
                  onLanguageChange={handleLanguageChange}
                  isExpanded={isChatExpanded}
                  onToggleExpand={() => {
                if (!isChatExpanded) {
                  setIsChatExpanded(true);
                  setIsPhoneFrameMode(false);
                } else {
                  setIsChatExpanded(false);
                }
              }}
                  onNavigateToTab={(tab) => {
                    setActiveSubScreen('none');
                    setActiveTab(tab);
                  }}
                />
              )}

              {activeTab === 'communication' && (
                <CommunicationScreen currentLang={currentLang} />
              )}

              {activeTab === 'profile' && (
                <ProfileSettingsScreen
                  currentLang={currentLang}
                  onLanguageChange={handleLanguageChange}
                  onNavigateToLocation={() => setActiveSubScreen('location')}
                  onNavigateToEmergencyInfo={() => setActiveSubScreen('emergency-info')}
                  onOpenArchitecture={() => setIsArchitectureOpen(true)}
                  onDataReset={handleDataReset}
                />
              )}
            </>
          )}
        </main>

        {/* 5-Item Rounded White Bottom Navigation Bar */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveSubScreen('none');
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          currentLang={currentLang}
          unreadAlertCount={alerts.filter((a) => a.severity === 'critical').length}
        />

        {/* Drawer Menu (Hamburger) */}
        <DrawerMenu
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          currentLang={currentLang}
          onLanguageChange={handleLanguageChange}
          location={location}
          onNavigate={handleDrawerNavigate}
          onOpenArchitecture={() => setIsArchitectureOpen(true)}
        />

        {/* Notification History Sheet (Bell) */}
        <NotificationHistorySheet
          isOpen={isNotificationsOpen}
          onClose={() => setIsNotificationsOpen(false)}
          notifications={notifications}
          onMarkAsRead={handleMarkNotificationAsRead}
          onSelectAlertById={handleSelectAlertById}
        />

        {/* Add Community Report Bottom Sheet (PLUS Button) */}
        <AddReportBottomSheet
          isOpen={isAddReportOpen}
          onClose={() => setIsAddReportOpen(false)}
          currentLang={currentLang}
          currentDistrict={location.district}
          currentState={location.state}
          onSaveReport={handleSaveCommunityReport}
        />

        {/* Flutter Architecture Roadmap Modal */}
        <ArchitectureModal
          isOpen={isArchitectureOpen}
          onClose={() => setIsArchitectureOpen(false)}
        />
      </div>

      {/* First-Launch Runtime Permission Onboarding */}
      {permissionSnapshot.firstLaunchPending && (
        <FirstLaunchPermissionsModal
          snapshot={permissionSnapshot}
          onContinue={() => PermissionService.completeFirstLaunchOnboarding()}
        />
      )}
    </div>
  );
}
