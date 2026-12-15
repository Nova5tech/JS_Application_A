import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { apiClient } from '../../services/api/client';

export interface ConnectionIndicatorProps {
  serverUrl?: string;
}

export const ConnectionIndicator: React.FC<ConnectionIndicatorProps> = ({
  serverUrl
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  const checkHealth = async () => {
    setIsChecking(true);
    try {
      if (serverUrl) {
        const res = await fetch(`${serverUrl}/api/health`, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        });
        setIsOnline(res.ok);
      } else {
        await apiClient.get('health');
        setIsOnline(true);
      }
    } catch {
      setIsOnline(false);
    } finally {
      setIsChecking(false);
      setLastChecked(new Date());
    }
  };

  useEffect(() => {
    checkHealth();
    // Ping backend health every 15 seconds
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, [serverUrl]);

  return (
    <div className="flex items-center gap-2 select-none">
      <button
        type="button"
        onClick={checkHealth}
        disabled={isChecking}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer hover:shadow-sm ${
          isOnline
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            : 'bg-red-50 text-red-700 border-red-200 animate-pulse hover:bg-red-100'
        }`}
        title={`Status: ${isOnline ? 'Connected' : 'Disconnected'} (Last probed: ${lastChecked.toLocaleTimeString()}). Click to re-test.`}
      >
        {isOnline ? (
          <>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <Wifi className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">LAN Server Online</span>
          </>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Server Disconnected</span>
          </>
        )}
      </button>

      <button
        onClick={checkHealth}
        disabled={isChecking}
        className="p-1 rounded text-gray-400 hover:text-navy-800 hover:bg-gray-100 transition disabled:opacity-50 cursor-pointer"
        title="Check server connection"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
      </button>
    </div>
  );
};
