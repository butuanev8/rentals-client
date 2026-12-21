import React, { useState, useMemo } from 'react';
import { useRental } from '../../context/RentalContext';
import { 
  Users, 
  Search, 
  UserPlus, 
  Award, 
  Calendar, 
  Phone, 
  Eye, 
  Edit3, 
  Plus, 
  X,
  Download,
  Building2,
  CheckCircle2,
  Printer,
  Gift
} from 'lucide-react';
import { Driver, BranchName } from '../../types';
import { normalizePersonName } from '../../utils/normalizePersonName';

export const DriverListView: React.FC = () => {
  const { 
    drivers, 
    currentBranch, 
    setActiveDriverProfileModal, 
    registerDriver, 
    updateDriver, 
    exportReportToCSV,
    rewardVouchers,
    printRewardVoucher,
    redeemRewardVoucher,
    currentRole
  } = useRental();

  const [searchQuery, setSearchQuery] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [rewardDriverId, setRewardDriverId] = useState<string | null>(null);
  const [selectedVoucherId, setSelectedVoucherId] = useState('');
  const [voucherMessage, setVoucherMessage] = useState('');
  const [registrationError, setRegistrationError] = useState('');

  const closeRegistration = () => {
    setShowRegisterModal(false);
    setRegistrationError('');
  };

  // New Driver Form state
  const [newDriver, setNewDriver] = useState({
    name: '',
    contactNumber: '',
    email: '',
    licenseNumber: '',
    branch: (currentBranch === 'All' ? 'Branch 1 - Main Hub' : currentBranch) as BranchName,
    emergencyContact: '',
    emergencyPhone: '',
    notes: ''
  });

  const filteredDrivers = useMemo(() => {
    return drivers.filter(d => {
      if (currentBranch !== 'All' && d.branch !== currentBranch) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match = 
          d.name.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q) ||
          d.contactNumber.includes(q) ||
          d.licenseNumber.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [drivers, currentBranch, searchQuery]);

  const handleCreateDriver = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedName = normalizePersonName(newDriver.name);
    if (!normalizedName || !newDriver.contactNumber.trim() || !newDriver.licenseNumber.trim()) return;

    const result = registerDriver({ ...newDriver, name: normalizedName });
    if (!result.success) {
      setRegistrationError(result.error || 'Could not register this driver.');
      return;
    }
    closeRegistration();
    setNewDriver({
      name: '',
      contactNumber: '',
      email: '',
      licenseNumber: '',
      branch: (currentBranch === 'All' ? 'Branch 1 - Main Hub' : currentBranch) as BranchName,
      emergencyContact: '',
      emergencyPhone: '',
      notes: ''
    });
  };

  const handleUpdateDriverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDriver) return;
    updateDriver(editingDriver.id, editingDriver);
    setEditingDriver(null);
  };

  const handleExport = () => {
    exportReportToCSV('drivers_directory', filteredDrivers.map(d => ({
      DriverID: d.id,
      FullName: d.name,
      Phone: d.contactNumber,
      Email: d.email,
      License: d.licenseNumber,
      Branch: d.branch,
      TotalRentals: d.totalRentalsCount,
      RewardProgress: `${d.currentRewardPoints ?? 0}%`,
      AvailableVouchers: rewardVouchers.filter(v => v.driverId === d.id && v.status !== 'REDEEMED').length,
      ActiveRental: d.activeRentalId || 'None',
      RegisteredOn: d.registrationDate,
      EmergencyContact: `${d.emergencyContact} (${d.emergencyPhone})`
    })));
  };

  const activeRewardDriver = drivers.find(driver => driver.id === rewardDriverId);
  const driverVouchers = rewardVouchers.filter(voucher => voucher.driverId === rewardDriverId);
  const selectedVoucher = driverVouchers.find(voucher => voucher.id === selectedVoucherId);
  const availableVouchers = driverVouchers.filter(voucher => voucher.status !== 'REDEEMED');

  const handlePrintRewardVoucher = () => {
    if (!selectedVoucher) return;
    const voucherId = selectedVoucher.id;
    let printFinished = false;
    const finishPrint = () => {
      if (printFinished) return;
      printFinished = true;
      document.body.classList.remove('reward-voucher-printing');
      printRewardVoucher(voucherId);
    };
    window.addEventListener('afterprint', finishPrint, { once: true });
    document.body.classList.add('reward-voucher-printing');
    window.print();
    window.setTimeout(finishPrint, 1000);
  };

  const handleRedeemRewardVoucher = () => {
    if (!selectedVoucher) return;
    const result = redeemRewardVoucher(selectedVoucher.id);
    if (result.success) {
      setSelectedVoucherId(availableVouchers.find(voucher => voucher.id !== selectedVoucher.id)?.id || '');
    }
    setVoucherMessage(result.success ? 'Voucher redemption confirmed.' : result.error || 'Could not redeem voucher.');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            <Users className="w-4 h-4" />
            <span>Driver Directory & Profiles</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 font-display mt-1">
            Registered Drivers ({drivers.length} Members)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Driver records, returned-battery reward progress, and free voucher management.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register New Driver</span>
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Driver Name, DRV ID, Mobile Phone, or License Number..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Drivers Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          {filteredDrivers.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              No registered drivers matching your query.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-medium">
                  <th className="px-4 py-3">Driver ID</th>
                  <th className="px-4 py-3">Full Name</th>
                  <th className="px-4 py-3">Contact Number</th>
                  <th className="px-4 py-3">License No.</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Active Rental</th>
                  <th className="px-4 py-3 text-center">Total Rentals</th>
                  <th className="px-4 py-3">Accumulated points</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDrivers.map(d => {
                  const hasActive = Boolean(d.activeRentalId);
                  const progress = d.currentRewardPoints ?? 0;
                  const vouchersAvailable = rewardVouchers.filter(voucher => voucher.driverId === d.id && voucher.status !== 'REDEEMED').length;

                  return (
                    <tr key={d.id} className={`transition-colors ${vouchersAvailable > 0 ? 'bg-emerald-50/60 hover:bg-emerald-50' : 'hover:bg-slate-50/80'}`}>
                      <td className="px-4 py-3 font-mono font-bold text-slate-800">
                        {d.id}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {d.name}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          Reg: {d.registrationDate}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        {d.contactNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        {d.licenseNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-600 truncate max-w-32.5">
                        {d.branch.replace(' - Main Hub', '').replace(' - Metro Station', '')}
                      </td>
                      <td className="px-4 py-3">
                        {hasActive ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 font-mono">
                            {d.activeRentalId}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">None (Available)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">
                        {d.totalRentalsCount}
                      </td>
                      <td className="px-4 py-3 min-w-48">
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <span className="font-mono font-bold text-slate-900">{progress}%</span>
                          <span className={vouchersAvailable > 0 ? 'font-bold text-emerald-800' : 'font-semibold text-slate-500'}>
                            {vouchersAvailable > 0 ? `${vouchersAvailable} FREE VOUCHER${vouchersAvailable === 1 ? '' : 'S'} AVAILABLE` : 'IN PROGRESS'}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 overflow-hidden" role="progressbar" aria-label={`${d.name} reward progress`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                          <div className="h-full rounded-full bg-emerald-600 transition-[width]" style={{ width: `${Math.min(progress, 100)}%` }} />
                        </div>
                        <span className="mt-1 block text-[10px] text-slate-500">{100 - progress}% to next voucher · {rewardVouchers.filter(voucher => voucher.driverId === d.id).length} earned</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setActiveDriverProfileModal(d)}
                            title="View Profile & Rental History"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setRewardDriverId(d.id);
                              setSelectedVoucherId(rewardVouchers.find(voucher => voucher.driverId === d.id && voucher.status !== 'REDEEMED')?.id || '');
                              setVoucherMessage('');
                            }}
                            disabled={vouchersAvailable === 0}
                            title={vouchersAvailable > 0 ? 'Print or redeem an available voucher' : 'No available vouchers'}
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Print ({vouchersAvailable})
                          </button>
                          <button
                            onClick={() => setEditingDriver(d)}
                            title="Edit Information"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Register Driver Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-300" />
                <span className="font-bold text-base font-display">New Driver Registration</span>
              </div>
              <button
                onClick={closeRegistration}
                aria-label="Close driver registration"
                className="p-1 text-slate-300 hover:text-white rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDriver} className="p-6 space-y-4 text-xs">
              {registrationError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{registrationError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Driver First Name *</label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={100}
                    value={newDriver.name}
                    onChange={(e) => setNewDriver({ ...newDriver, name: e.target.value })}
                    onBlur={() => setNewDriver((driver) => ({ ...driver, name: normalizePersonName(driver.name) }))}
                    placeholder="e.g. Roberto"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--logo-primary-strong)]"
                  />
                </div> <div>
                  <label className="block text-slate-700 font-semibold mb-1">Driver Last Name *</label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={100}
                   
                    // onChange={(e) => setNewDriver({ ...newDriver, name: e.target.value })}
                    // onBlur={() => setNewDriver((driver) => ({ ...driver, name: normalizePersonName(driver.name) }))}
                    placeholder="e.g. Gomez"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--logo-primary-strong)]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Mobile Contact *</label>
                  <input
                    type="tel"
                    required
                    value={newDriver.contactNumber}
                    onChange={(e) => { setNewDriver({ ...newDriver, contactNumber: e.target.value }); setRegistrationError(''); }}
                    placeholder="e.g. 0917-882-9901"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Driver License Number *</label>
                  <input
                    type="text"
                    required
                    value={newDriver.licenseNumber}
                    onChange={(e) => { setNewDriver({ ...newDriver, licenseNumber: e.target.value }); setRegistrationError(''); }}
                    placeholder="e.g. N01-18-994821"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Assigned Home Branch</label>
                  <select
                    value={newDriver.branch}
                    onChange={(e) => setNewDriver({ ...newDriver, branch: e.target.value as BranchName })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="Branch 1 - Main Hub">Branch 1 - Main Hub</option>
                    <option value="Branch 2 - Metro Station">Branch 2 - Metro Station</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Emergency Contact Person</label>
                  <input
                    type="text"
                    value={newDriver.emergencyContact}
                    onChange={(e) => setNewDriver({ ...newDriver, emergencyContact: e.target.value })}
                    placeholder="e.g. Gina Gomez (Spouse)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Emergency Phone</label>
                  <input
                    type="tel"
                    value={newDriver.emergencyPhone}
                    onChange={(e) => { setNewDriver({ ...newDriver, emergencyPhone: e.target.value }); setRegistrationError(''); }}
                    placeholder="e.g. 0917-882-9900"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Notes / Operating Remarks</label>
                <input
                  type="text"
                  value={newDriver.notes}
                  onChange={(e) => setNewDriver({ ...newDriver, notes: e.target.value })}
                  placeholder="e.g. Delivery rider for local grocery store."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeRegistration}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg cursor-pointer shadow-xs"
                >
                  Save Driver Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Driver Modal */}
      {editingDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <span className="font-bold text-base font-display">Edit Driver: {editingDriver.name}</span>
              <button
                onClick={() => setEditingDriver(null)}
                className="p-1 text-slate-300 hover:text-white rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateDriverSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Driver Name</label>
                <input
                  type="text"
                  value={editingDriver.name}
                  onChange={(e) => setEditingDriver({ ...editingDriver, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={editingDriver.contactNumber}
                    onChange={(e) => setEditingDriver({ ...editingDriver, contactNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">License Number</label>
                  <input
                    type="text"
                    value={editingDriver.licenseNumber}
                    onChange={(e) => setEditingDriver({ ...editingDriver, licenseNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Emergency Contact</label>
                  <input
                    type="text"
                    value={editingDriver.emergencyContact}
                    onChange={(e) => setEditingDriver({ ...editingDriver, emergencyContact: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Emergency Phone</label>
                  <input
                    type="tel"
                    value={editingDriver.emergencyPhone}
                    onChange={(e) => setEditingDriver({ ...editingDriver, emergencyPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Internal Notes</label>
                <input
                  type="text"
                  value={editingDriver.notes || ''}
                  onChange={(e) => setEditingDriver({ ...editingDriver, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDriver(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeRewardDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto no-print">
          <div role="dialog" aria-modal="true" aria-labelledby="reward-voucher-dialog-title" className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-emerald-300" />
                <div>
                  <h2 id="reward-voucher-dialog-title" className="font-bold text-sm">Driver Reward Vouchers</h2>
                  <p className="text-[11px] text-slate-300">{activeRewardDriver.name}</p>
                </div>
              </div>
              <button onClick={() => setRewardDriverId(null)} className="p-1.5 text-slate-300 hover:text-white rounded cursor-pointer" aria-label="Close voucher manager">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {availableVouchers.length > 0 ? (
                <>
                  <label className="block text-xs font-semibold text-slate-700">
                    Select voucher
                    <select value={selectedVoucherId} onChange={event => { setSelectedVoucherId(event.target.value); setVoucherMessage(''); }} className="mt-1.5 w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-cyan-700">
                      {availableVouchers.map(voucher => <option key={voucher.id} value={voucher.id}>{voucher.id} · {voucher.status}</option>)}
                    </select>
                  </label>
                  {selectedVoucher && (
                    <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-4 text-xs space-y-2">
                      <div className="flex justify-between gap-3"><span className="text-slate-600">Voucher ID</span><strong className="font-mono text-slate-900">{selectedVoucher.id}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-600">Earned</span><strong className="text-slate-900">{selectedVoucher.earnedAt}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-600">Status</span><strong className="text-emerald-800">{selectedVoucher.status}</strong></div>
                      {selectedVoucher.printedAt && <div className="flex justify-between"><span className="text-slate-600">Last printed</span><strong className="text-slate-900">{selectedVoucher.printedAt}</strong></div>}
                    </div>
                  )}
                  {voucherMessage && <p className="text-xs font-semibold text-emerald-800" role="status">{voucherMessage}</p>}
                </>
              ) : (
                <p className="py-8 text-center text-sm text-slate-500">This driver has no available vouchers.</p>
              )}
              <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4">
                <button onClick={() => setRewardDriverId(null)} className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer">Close</button>
                <div className="flex gap-2">
                  {currentRole === 'Administrator' && selectedVoucher && (
                    <button onClick={handleRedeemRewardVoucher} disabled={selectedVoucher.status === 'REDEEMED'} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg disabled:opacity-50 cursor-pointer">
                      <CheckCircle2 className="w-4 h-4" /> Confirm redemption
                    </button>
                  )}
                  <button onClick={handlePrintRewardVoucher} disabled={!selectedVoucher || selectedVoucher.status === 'REDEEMED'} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50 cursor-pointer">
                    <Printer className="w-4 h-4" /> Print voucher
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedVoucher && (
        <article id="reward-print" className="reward-voucher-print-view print-card" aria-label="Printable free voucher">
          <header className="flex items-center justify-between border-b-2 border-slate-900 pb-5">
            <div className="flex items-center gap-3">
              <img src="/assets/img/ButuanEvLogo.png" alt="ButuanEV" className="w-16 h-16 object-contain" />
              <div><h2 className="text-xl font-black tracking-tight text-slate-950">BUTUANEV</h2><p className="text-xs text-slate-600">Battery Rental &amp; Swap Services</p></div>
            </div>
            <div className="text-right"><p className="text-[10px] uppercase tracking-widest text-emerald-800 font-bold">Driver rewards</p><h1 className="text-2xl font-black text-emerald-800">FREE VOUCHER</h1></div>
          </header>
          <div className="text-center py-8 border-b border-dashed border-slate-300">
            <p className="text-xs uppercase tracking-wider text-slate-500">Voucher ID</p>
            <p className="mt-1 text-2xl font-bold font-mono tracking-wider text-slate-900">{selectedVoucher.id}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-5 py-6 text-sm">
            <div><p className="text-xs text-slate-500">Driver</p><p className="font-bold text-slate-900">{selectedVoucher.driverName}</p></div>
            <div><p className="text-xs text-slate-500">Driver ID</p><p className="font-mono font-semibold text-slate-900">{selectedVoucher.driverId}</p></div>
            <div><p className="text-xs text-slate-500">Date earned</p><p className="font-semibold text-slate-900">{selectedVoucher.earnedAt}</p></div>
            <div><p className="text-xs text-slate-500">Status</p><p className="font-bold text-emerald-800">{selectedVoucher.status}</p></div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-800"><strong>Reward:</strong> One free battery rental voucher. Present this voucher to an authorized ButuanEV staff member to claim.</div>
          <footer className="grid grid-cols-2 gap-10 pt-12 text-center text-xs text-slate-600">
            <div className="border-t border-slate-400 pt-2">Driver signature</div><div className="border-t border-slate-400 pt-2">Authorized signature</div>
          </footer>
        </article>
      )}
    </div>
  );
};
