/**
 * THE ALERTER — Real-time Network Connectivity & API Reachability Service
 * 
 * Provides honest, real-time connectivity status:
 * - Distinguishes local network interface (Wi-Fi/Cellular) from usable internet connectivity.
 * - Separates network connectivity from weather API reachability.
 * - Responds immediately to browser 'online' and 'offline' events without app restart.
 * - Supports emergency drill simulated offline mode.
 */

import { StorageService } from './storage';

export type NetworkStatusType = 'ONLINE' | 'OFFLINE';
export type ApiReachabilityType = 'REACHABLE' | 'UNREACHABLE' | 'CHECKING' | 'OFFLINE';

export interface ConnectivitySnapshot {
  networkStatus: NetworkStatusType;
  isUsableConnection: boolean;
  apiReachability: ApiReachabilityType;
  isSimulatedOffline: boolean;
  lastCheckedAt: string;
}

export type ConnectivityListener = (status: ConnectivitySnapshot) => void;

class ConnectivityService {
  private networkStatus: NetworkStatusType = 'ONLINE';
  private isUsableConnection: boolean = true;
  private apiReachability: ApiReachabilityType = 'CHECKING';
  private isSimulatedOffline: boolean = false;
  private lastCheckedAt: string = new Date().toISOString();
  private listeners = new Set<ConnectivityListener>();
  private checkIntervalId: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.networkStatus = navigator.onLine ? 'ONLINE' : 'OFFLINE';
      this.isUsableConnection = navigator.onLine;
      this.isSimulatedOffline = StorageService.isSimulatedOffline();
      this.setupEventListeners();
      // Initial non-blocking reachability test
      this.checkUsableConnection();
    }
  }

  private setupEventListeners() {
    window.addEventListener('online', () => {
      this.networkStatus = 'ONLINE';
      this.checkUsableConnection();
    });

    window.addEventListener('offline', () => {
      this.networkStatus = 'OFFLINE';
      this.isUsableConnection = false;
      this.apiReachability = 'OFFLINE';
      this.lastCheckedAt = new Date().toISOString();
      this.notify();
    });

    // Check reachability periodically every 30 seconds if online
    this.checkIntervalId = window.setInterval(() => {
      if (this.networkStatus === 'ONLINE' && !this.isSimulatedOffline) {
        this.checkUsableConnection();
      }
    }, 30000);
  }

  /**
   * Tests whether the network connection is genuinely usable by verifying reachability
   */
  public async checkUsableConnection(): Promise<boolean> {
    const isBrowserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (this.isSimulatedOffline || !isBrowserOnline) {
      this.networkStatus = 'OFFLINE';
      this.isUsableConnection = false;
      this.apiReachability = 'OFFLINE';
      this.lastCheckedAt = new Date().toISOString();
      this.notify();
      return false;
    }

    try {
      // Lightweight reachability probe with short 3s timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      // Probe Open-Meteo or lightweight 204 endpoint
      const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=temperature_2m', {
        method: 'HEAD',
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timeout);

      this.networkStatus = 'ONLINE';
      this.isUsableConnection = true;
      this.apiReachability = response.ok ? 'REACHABLE' : 'UNREACHABLE';
    } catch {
      // If the specific endpoint was unreachable but browser reports online:
      // Try one fallback probe
      try {
        const fallbackCtrl = new AbortController();
        const fbTimeout = setTimeout(() => fallbackCtrl.abort(), 2000);
        await fetch('https://httpbin.org/status/200', {
          method: 'HEAD',
          signal: fallbackCtrl.signal,
          mode: 'no-cors',
        });
        clearTimeout(fbTimeout);
        this.networkStatus = 'ONLINE';
        this.isUsableConnection = true;
        this.apiReachability = 'UNREACHABLE'; // Internet works, but weather API unreachable
      } catch {
        // No internet routing despite local adapter
        this.networkStatus = 'OFFLINE';
        this.isUsableConnection = false;
        this.apiReachability = 'OFFLINE';
      }
    }

    this.lastCheckedAt = new Date().toISOString();
    this.notify();
    return this.isUsableConnection;
  }

  public setSimulatedOffline(simulated: boolean): void {
    this.isSimulatedOffline = simulated;
    StorageService.setSimulatedOffline(simulated);
    if (simulated) {
      this.apiReachability = 'OFFLINE';
    } else {
      this.checkUsableConnection();
    }
    this.notify();
  }

  public recordWeatherApiResult(success: boolean): void {
    const isBrowserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (this.isSimulatedOffline || !isBrowserOnline) {
      this.apiReachability = 'OFFLINE';
    } else {
      this.apiReachability = success ? 'REACHABLE' : 'UNREACHABLE';
    }
    this.notify();
  }

  public getSnapshot(): ConnectivitySnapshot {
    return {
      networkStatus: this.isSimulatedOffline ? 'OFFLINE' : this.networkStatus,
      isUsableConnection: !this.isSimulatedOffline && this.isUsableConnection,
      apiReachability: this.isSimulatedOffline ? 'OFFLINE' : this.apiReachability,
      isSimulatedOffline: this.isSimulatedOffline,
      lastCheckedAt: this.lastCheckedAt,
    };
  }

  public subscribe(listener: ConnectivityListener): () => void {
    this.listeners.add(listener);
    // Emit initial snapshot
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch (err) {
        console.error('Connectivity listener error:', err);
      }
    }
  }

  public dispose() {
    if (this.checkIntervalId !== null) {
      clearInterval(this.checkIntervalId);
    }
  }
}

export const connectivityService = new ConnectivityService();
