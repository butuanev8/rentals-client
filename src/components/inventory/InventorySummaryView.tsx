import React from 'react';
import { Battery, Car, CircleAlert, Layers, PackageCheck } from 'lucide-react';
import { useRental } from '../../context/RentalContext';
import { BatteryStatus, UnitStatus } from '../../types';

const batteryStatuses: BatteryStatus[] = [
  'Available', 'Reserved', 'Rented', 'Charging', 'Damaged', 'Maintenance', 'Lost/Missing', 'Retired'
];
const unitStatuses: UnitStatus[] = ['Available', 'Reserved', 'Rented', 'Maintenance', 'Damaged', 'Retired'];

const statusTone: Record<string, string> = {
  Available: 'bg-emerald-500',
  Reserved: 'bg-violet-500',
  Rented: 'bg-blue-500',
  Charging: 'bg-amber-500',
  Damaged: 'bg-red-500',
  Maintenance: 'bg-orange-500',
  'Lost/Missing': 'bg-slate-500',
  Retired: 'bg-slate-300',
};

export const InventorySummaryView: React.FC = () => {
  const { batteries, units, currentBranch, setCurrentTab } = useRental();
  const branchBatteries = currentBranch === 'All' ? batteries : batteries.filter(item => item.branch === currentBranch);
  const branchUnits = currentBranch === 'All' ? units : units.filter(item => item.branch === currentBranch);

  const batteryAvailable = branchBatteries.filter(item => item.status === 'Available').length;
  const unitAvailable = branchUnits.filter(item => item.status === 'Available').length;
  const assignedCount = [...branchBatteries, ...branchUnits].filter(item => item.status === 'Rented' || item.status === 'Reserved').length;
  const attentionCount = [...branchBatteries, ...branchUnits].filter(item =>
    item.status === 'Damaged' || item.status === 'Maintenance' || item.status === 'Lost/Missing'
  ).length;

  const renderStatusList = (statuses: string[], items: { status: string }[]) => (
    <div className="divide-y divide-slate-100">
      {statuses.map(status => {
        const count = items.filter(item => item.status === status).length;
        return (
          <div key={status} className="flex items-center justify-between py-2.5 text-sm">
            <span className="flex items-center gap-2 text-slate-700">
              <span className={`h-2.5 w-2.5 rounded-full ${statusTone[status] || 'bg-slate-400'}`} />
              {status}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">{count}</span>
          </div>
        );
      })}
    </div>
  );

  const summaryCards = [
    { label: 'Total assets', value: branchBatteries.length + branchUnits.length, icon: Layers, tone: 'text-slate-700 bg-slate-100' },
    { label: 'Available', value: batteryAvailable + unitAvailable, icon: PackageCheck, tone: 'text-emerald-700 bg-emerald-50' },
    { label: 'Rented or reserved', value: assignedCount, icon: Car, tone: 'text-blue-700 bg-blue-50' },
    { label: 'Needs attention', value: attentionCount, icon: CircleAlert, tone: 'text-amber-700 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Layers className="h-4 w-4" />
              Fleet overview
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900">Inventory Summary</h1>
            <p className="mt-1 text-sm text-slate-500">Asset counts by type and current status for {currentBranch === 'All' ? 'all branches' : currentBranch}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCurrentTab('batteries')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Manage batteries</button>
            <button onClick={() => setCurrentTab('units')} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Manage EV units</button>
          </div>
        </div>
      </header>

      <section aria-label="Inventory totals" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(card => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">{card.label}</span>
                <span className={`grid h-9 w-9 place-items-center rounded-lg ${card.tone}`}><Icon className="h-4 w-4" /></span>
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{card.value}</div>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-2 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Battery className="h-4 w-4 text-emerald-700" />
            <h2 className="font-semibold text-slate-900">Batteries</h2>
            <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{branchBatteries.length} total</span>
          </div>
          {renderStatusList(batteryStatuses, branchBatteries)}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-2 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Car className="h-4 w-4 text-blue-700" />
            <h2 className="font-semibold text-slate-900">EV units</h2>
            <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{branchUnits.length} total</span>
          </div>
          {renderStatusList(unitStatuses, branchUnits)}
        </div>
      </section>
    </div>
  );
};
