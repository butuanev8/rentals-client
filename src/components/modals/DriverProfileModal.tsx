import React from 'react';
import { useRental } from '../../context/RentalContext';
import { X, User, Phone, Mail, Award, Calendar, Shield, Battery, Car, History, Sparkles } from 'lucide-react';

export const DriverProfileModal: React.FC = () => {
  const { 
    activeDriverProfileModal, 
    setActiveDriverProfileModal, 
    rentals, 
    setActiveRentalDetailModal,
    setCurrentTab,
    rewardTransactions,
    rewardVouchers
  } = useRental();

  if (!activeDriverProfileModal) return null;

  const driver = activeDriverProfileModal;
  const driverRentals = rentals.filter(r => r.driverId === driver.id);
  const driverRewardTransactions = rewardTransactions.filter(item => item.driverId === driver.id);
  const driverRewardVouchers = rewardVouchers.filter(item => item.driverId === driver.id);

  const handleStartRentalForDriver = () => {
    setActiveDriverProfileModal(null);
    setCurrentTab('new-rental');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
              {driver.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base font-display">{driver.name}</span>
                <span className="text-xs font-mono text-emerald-400 bg-slate-800 px-2 py-0.5 rounded font-medium">
                  {driver.id}
                </span>
              </div>
              <p className="text-xs text-cyan-200">Registered on {driver.registrationDate} · {driver.branch}</p>
            </div>
          </div>
          <button
            onClick={() => setActiveDriverProfileModal(null)}
            className="p-1 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Tabs / Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Driver Quick Stats Banner */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg text-center">
              <span className="text-slate-400 text-[11px] block uppercase font-medium">Total Rentals</span>
              <span className="text-2xl font-bold font-mono text-slate-900">{driver.totalRentalsCount}</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-lg text-center">
              <span className="text-emerald-700 text-[11px] block uppercase font-semibold">Voucher Progress</span>
              <span className="text-2xl font-bold font-mono text-emerald-800">{driver.currentRewardPoints ?? 0}%</span>
            </div>
            <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-lg text-center">
              <span className="text-blue-700 text-[11px] block uppercase font-medium">Active Contract</span>
              <span className="text-sm font-bold font-mono text-blue-900 block mt-1">
                {driver.activeRentalId ? driver.activeRentalId : 'None (Available)'}
              </span>
            </div>
          </div>

          {/* Personal & Contact Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-lg p-4 space-y-2.5">
              <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 uppercase tracking-wide">
                <User className="w-4 h-4 text-slate-500" />
                Driver Credentials
              </h4>
              <div className="space-y-1.5 pt-1 text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-500">License Number:</span>
                  <span className="font-mono font-medium text-slate-900">{driver.licenseNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Home Branch:</span>
                  <span className="text-slate-900">{driver.branch}</span>
                </div>
                {driver.notes && (
                  <div className="pt-2 text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded">
                    Remarks: {driver.notes}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-2.5">
              <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 uppercase tracking-wide">
                <Phone className="w-4 h-4 text-slate-500" />
                Contact & Emergency
              </h4>
              <div className="space-y-1.5 pt-1 text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mobile Phone:</span>
                  <span className="font-mono font-medium text-slate-900">{driver.contactNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Email Address:</span>
                  <span className="text-slate-900">{driver.email}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-100">
                  <span className="text-slate-500">Emergency Contact:</span>
                  <span className="font-medium text-slate-900">{driver.emergencyContact}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Emergency Phone:</span>
                  <span className="font-mono text-slate-900">{driver.emergencyPhone}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Reward point and voucher history */}
          <div className="border border-emerald-200 rounded-lg overflow-hidden text-xs">
            <div className="bg-emerald-50 px-4 py-3 flex items-center justify-between border-b border-emerald-100">
              <div className="flex items-center gap-1.5 text-emerald-900 font-semibold">
                <Award className="w-4 h-4 text-emerald-700" />
                <span>Free Voucher Rewards</span>
              </div>
              <span className="text-[11px] text-emerald-800 font-semibold">{100 - (driver.currentRewardPoints ?? 0)}% to next voucher</span>
            </div>
            <div className="p-4 space-y-4">
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden" role="progressbar" aria-label="Reward progress" aria-valuenow={driver.currentRewardPoints ?? 0} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${Math.min(driver.currentRewardPoints ?? 0, 100)}%` }} />
              </div>
              <div>
                <h4 className="font-semibold text-slate-700 mb-2">Reward transaction history ({driverRewardTransactions.length})</h4>
                {driverRewardTransactions.length === 0 ? <p className="text-slate-400 italic py-2">No successful battery returns have earned reward points yet.</p> : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead><tr className="text-slate-500 border-b border-slate-200"><th className="py-2 pr-3 font-medium">Date</th><th className="py-2 pr-3 font-medium">Rental</th><th className="py-2 pr-3 font-medium text-right">Returned</th><th className="py-2 font-medium text-right">Progress</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">{driverRewardTransactions.map(item => (
                        <tr key={item.id}><td className="py-2 pr-3 text-slate-600">{item.date}</td><td className="py-2 pr-3 font-mono text-slate-700">{item.rentalId}</td><td className="py-2 pr-3 text-right font-mono text-emerald-800">+{item.rewardPointsEarned}%</td><td className="py-2 text-right font-mono text-slate-700">{item.previousAccumulatedPoints}% → {item.updatedAccumulatedPoints}%</td></tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
              <div>
                <h4 className="font-semibold text-slate-700 mb-2">Voucher history ({driverRewardVouchers.length})</h4>
                {driverRewardVouchers.length === 0 ? <p className="text-slate-400 italic py-2">No vouchers earned yet.</p> : (
                  <div className="space-y-2">{driverRewardVouchers.map(voucher => (
                    <div key={voucher.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-slate-50 border border-slate-100">
                      <div><strong className="font-mono text-slate-900">{voucher.id}</strong><span className="block text-[10px] text-slate-500">Earned {voucher.earnedAt}{voucher.redeemedAt ? ` · Redeemed ${voucher.redeemedAt}` : voucher.printedAt ? ` · Printed ${voucher.printedAt}` : ''}</span></div>
                      <span className={`px-2 py-1 rounded text-[10px] font-bold ${voucher.status === 'REDEEMED' ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'}`}>{voucher.status}</span>
                    </div>
                  ))}</div>
                )}
              </div>
            </div>
          </div>

          {/* Rental History Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
            <div className="bg-slate-100 px-4 py-2.5 font-semibold text-slate-700 flex items-center gap-1.5">
              <History className="w-4 h-4 text-slate-500" />
              <span>Rental History ({driverRentals.length} Records)</span>
            </div>
            <div className="overflow-x-auto">
              {driverRentals.length === 0 ? (
                <div className="p-6 text-center text-slate-400">No rental transactions yet for this driver.</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                      <th className="px-3 py-2 font-medium">TRX ID</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Item Code(s)</th>
                      <th className="px-3 py-2 font-medium">Rental Date</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium text-right">Fee</th>
                      <th className="px-3 py-2 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {driverRentals.map(r => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-mono font-semibold text-slate-800">{r.id}</td>
                        <td className="px-3 py-2 text-slate-700">{r.rentalType}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                          {r.batteryCode || ''} {r.unitCode ? `· ${r.unitCode}` : ''}
                        </td>
                        <td className="px-3 py-2 text-slate-500 font-mono text-[11px]">{r.rentalDate.split(' ')[0]}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            r.status === 'Active' ? 'bg-blue-100 text-blue-800' :
                            r.status === 'Reserved' ? 'bg-amber-100 text-amber-800' :
                            r.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-right font-medium">₱{r.totalAmountDue.toFixed(2)}</td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => {
                              setActiveDriverProfileModal(null);
                              setActiveRentalDetailModal(r);
                            }}
                            className="px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-200 rounded font-medium cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => setActiveDriverProfileModal(null)}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handleStartRentalForDriver}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors shadow-xs cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Create Rental For {driver.name.split(' ')[0]}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
