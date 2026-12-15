import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Scale,
  Printer,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Send,
  Copy,
  Check,
  Terminal
} from 'lucide-react';
import { WeighmentTicketDto } from '@quarrybooks/shared';
import { Card, Button, Input, useToast } from '../../components/ui';
import { apiClient } from '../../services/api/client';
import { useAuth } from '../../context/AuthContext';
import { useCompany } from '../../context/CompanyContext';

export interface LiveWeighbridgeReading {
  gateId: string;
  gateName: string;
  weightKg: number;
  weightMt: number;
  stability: 'ST' | 'US';
  mode: 'GS' | 'NT' | 'TR';
  rawPacket: string;
  gatewayStatus: 'ONLINE' | 'OFFLINE';
  source: 'IOT_HTTPD' | 'SIMULATOR';
  updatedAt: string;
}

interface LiveWeighbridgeMonitorProps {
  onSlipSaved?: (ticket: WeighmentTicketDto) => void;
}

export const LiveWeighbridgeMonitor: React.FC<LiveWeighbridgeMonitorProps> = ({
  onSlipSaved
}) => {
  const { isReadOnly, hasPermission } = useAuth();
  const { company } = useCompany();
  const { showSuccess, showError, showWarning } = useToast();

  const [reading, setReading] = useState<LiveWeighbridgeReading>({
    gateId: 'gate-1',
    gateName: 'Weighbridge Gate #1',
    weightKg: 0,
    weightMt: 0,
    stability: 'ST',
    mode: 'GS',
    rawPacket: 'NO_SIGNAL',
    gatewayStatus: 'OFFLINE',
    source: 'IOT_HTTPD',
    updatedAt: new Date().toISOString()
  });

  const [streamConnected, setStreamConnected] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [tareWeightKg, setTareWeightKg] = useState('0');
  const [remarks, setRemarks] = useState('');
  const [savingSlip, setSavingSlip] = useState(false);

  const [customPacket, setCustomPacket] = useState('ST,GS,+0024850kg');
  const [simulating, setSimulating] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const eventSourceRef = useRef<EventSource | null>(null);
  const apiBaseUrl = apiClient.getBaseUrl();
  const ingestUrl = `${apiBaseUrl}/weighbridge/iot/ingest`;

  useEffect(() => {
    let isMounted = true;

    // Initial snapshot fetch
    apiClient
      .get<LiveWeighbridgeReading>('weighbridge/live', { gateId: 'gate-1' })
      .then((data) => {
        if (isMounted && data) {
          setReading(data);
        }
      })
      .catch(() => {});

    // Real-time SSE subscription (<1s browser sync)
    const streamUrl = `${apiBaseUrl}/weighbridge/live/stream?gateId=gate-1`;
    const es = new EventSource(streamUrl);
    eventSourceRef.current = es;

    es.onopen = () => {
      if (isMounted) setStreamConnected(true);
    };

    es.onmessage = (event) => {
      if (!isMounted) return;
      try {
        const parsed: LiveWeighbridgeReading = JSON.parse(event.data);
        setReading(parsed);
        setStreamConnected(true);
      } catch {
        // Ignore malformed heartbeat
      }
    };

    es.onerror = () => {
      if (isMounted) setStreamConnected(false);
    };

    return () => {
      isMounted = false;
      es.close();
      eventSourceRef.current = null;
    };
  }, [apiBaseUrl]);

  const sendIotPacket = async (rawPayload: string) => {
    setSimulating(true);
    try {
      const updated = await apiClient.post<LiveWeighbridgeReading>('weighbridge/iot/ingest', {
        raw: rawPayload,
        gateId: 'gate-1',
        source: 'SIMULATOR'
      });
      setReading(updated);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to ingest IoT weight packet';
      showError(msg, 'Gateway Ingestion Error');
    } finally {
      setSimulating(false);
    }
  };

  const handleSaveAndPrintSlip = async () => {
    if (isReadOnly || !hasPermission('vehicles:add')) {
      showError('Your role does not have permission to save weighment slips.', 'RBAC Restricted');
      return;
    }
    if (reading.weightKg <= 0) {
      showWarning('Live weight is 0 kg. Drive lorry onto platform or send a reading first.', 'Zero Weight');
      return;
    }
    if (!vehicleNumber.trim()) {
      showWarning('Please enter the Lorry / Vehicle Number before saving the slip.', 'Vehicle Required');
      return;
    }
    if (reading.stability === 'US') {
      showWarning(
        'Indicator status is UNSTABLE (US). Wait for STABLE (ST) before saving official weight.',
        'Unstable Reading'
      );
      return;
    }

    setSavingSlip(true);
    try {
      const ticket = await apiClient.post<WeighmentTicketDto>('weighbridge/live/save-slip', {
        companyId: company?.id || '50000000-0000-0000-0000-000000000001',
        gateId: 'gate-1',
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        tareWeightKg: parseFloat(tareWeightKg) || 0,
        grossWeightKg: reading.weightKg,
        remarks: remarks.trim() || undefined
      });
      showSuccess(`Saved Weighment Slip ${ticket.ticketNumber} (${reading.weightKg.toLocaleString('en-IN')} kg).`, 'Slip Saved');
      if (onSlipSaved) {
        onSlipSaved(ticket);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save weighment slip';
      showError(msg, 'Save Failed');
    } finally {
      setSavingSlip(false);
    }
  };

  const handleCopyIngestUrl = () => {
    navigator.clipboard?.writeText(ingestUrl).then(() => {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    });
  };

  const isOnline = reading.gatewayStatus === 'ONLINE';
  const isStable = reading.stability === 'ST';

  return (
    <div className="space-y-5">
      {/* Main Live Monitor Card (Matches PPT Slide 5) */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-charcoal-900" />
            <h3 className="text-base font-bold text-charcoal-900">
              {reading.gateName} — Live Monitor
            </h3>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-bold border ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : streamConnected
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-gray-100 text-gray-600 border-gray-300'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline
                  ? 'bg-emerald-500 animate-pulse'
                  : streamConnected
                  ? 'bg-amber-500'
                  : 'bg-gray-400'
              }`}
            />
            <span>
              {isOnline
                ? 'LIVE (0.5s)'
                : streamConnected
                ? 'STREAM READY • WAITING FOR GATEWAY'
                : 'OFFLINE'}
            </span>
          </div>
        </div>

        {/* LED Gross Weight Readout */}
        <div className="p-6 space-y-5">
          <div className="bg-[#091224] rounded-xl border-2 border-blue-600/70 py-8 px-6 text-center shadow-inner">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">
              LIVE LORRY GROSS WEIGHT
            </p>
            <div className="text-5xl sm:text-6xl font-mono font-extrabold text-[#22C55E] tracking-wider">
              {reading.weightKg.toLocaleString('en-IN')} <span className="text-3xl sm:text-4xl">kg</span>
            </div>
            <p className="mt-2.5 text-xs font-mono text-slate-400">
              {reading.weightMt.toFixed(3)} MT &nbsp;•&nbsp; Mode:{' '}
              {reading.mode === 'GS' ? 'Gross (GS)' : reading.mode === 'NT' ? 'Net (NT)' : 'Tare (TR)'}
              &nbsp;•&nbsp; Updated: {new Date(reading.updatedAt).toLocaleTimeString('en-IN')}
            </p>
          </div>

          {/* Indicator Status & Operator Action */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Indicator Status Card */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Indicator Status
                </p>
                <div className="flex items-center gap-2">
                  {isStable ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span
                    className={`text-sm font-bold ${
                      isStable ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {isStable
                      ? 'STABLE (ST) — Ready'
                      : 'UNSTABLE (US) — Lorry Moving'}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-600 border-t border-slate-200 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    {isOnline ? (
                      <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>Gateway:</span>
                  </span>
                  <span className="font-semibold">
                    {isOnline ? 'Online (Wi-Fi / 4G HTTPD Client)' : 'Offline (No recent packet)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Last Raw Packet:</span>
                  <code className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-800 font-mono text-[11px]">
                    {reading.rawPacket}
                  </code>
                </div>
              </div>
            </div>

            {/* Operator Action Card */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Operator Action
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Vehicle / Lorry No. *
                  </label>
                  <Input
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="e.g. AP-39-TB-4455"
                    disabled={isReadOnly}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Tare Weight (kg)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={tareWeightKg}
                    onChange={(e) => setTareWeightKg(e.target.value)}
                    placeholder="0"
                    disabled={isReadOnly}
                  />
                </div>
              </div>

              <div>
                <Input
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional material / party note (e.g. 20mm Aggregate)"
                  disabled={isReadOnly}
                />
              </div>

              <Button
                variant="primary"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold"
                icon={<Printer className="w-4 h-4" />}
                onClick={handleSaveAndPrintSlip}
                loading={savingSlip}
                disabled={isReadOnly || reading.weightKg <= 0}
              >
                Save Weight &amp; Print Slip
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* IoT Gateway HTTPD Client Config & Live Simulator */}
      <Card
        title="IoT Gateway (RS232-to-Wi-Fi / 4G DTU) Integration & Live Tester"
        subtitle="Configure USR-TCP232-302 / Waveshare HTTPD Client mode or simulate live indicator packets"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* Gateway Configuration Reference */}
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-charcoal-900 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-blue-600" />
                  HTTPD Client API Endpoint (POST or GET)
                </span>
                <button
                  type="button"
                  onClick={handleCopyIngestUrl}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 text-[11px] font-medium"
                >
                  {copiedUrl ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>
              <code className="block p-2 rounded bg-[#141414] text-emerald-400 font-mono text-[11px] break-all">
                {ingestUrl}
              </code>
              <p className="text-[11px] text-gray-600">
                Serial: <strong>9600 Baud, 8-N-1</strong> • Mode: <strong>HTTPD Client</strong> • Interval: <strong>500 ms</strong> • Supports raw strings like <code className="font-mono">ST,GS,+0024850kg</code> or <code className="font-mono">?raw=ST,GS,+0024850kg</code>.
              </p>
            </div>
          </div>

          {/* Live Packet Simulator */}
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="font-bold text-charcoal-900 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-600" />
                Simulate External IoT Packet
              </p>
              <div className="flex gap-2">
                <Input
                  value={customPacket}
                  onChange={(e) => setCustomPacket(e.target.value)}
                  placeholder="ST,GS,+0024850kg"
                />
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Send className="w-3.5 h-3.5" />}
                  onClick={() => sendIotPacket(customPacket)}
                  loading={simulating}
                  className="bg-charcoal-900 hover:bg-charcoal-800 text-white shrink-0"
                >
                  Send
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomPacket('ST,GS,+0024850kg');
                    sendIotPacket('ST,GS,+0024850kg');
                  }}
                  className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-semibold"
                >
                  Stable 24,850 kg
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomPacket('US,GS,+0018420kg');
                    sendIotPacket('US,GS,+0018420kg');
                  }}
                  className="px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-[11px] font-semibold"
                >
                  Unstable 18,420 kg
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomPacket('ST,GS,+0000000kg');
                    sendIotPacket('ST,GS,+0000000kg');
                  }}
                  className="px-2.5 py-1 rounded bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200 text-[11px] font-semibold"
                >
                  Zero (0 kg)
                </button>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LiveWeighbridgeMonitor;
