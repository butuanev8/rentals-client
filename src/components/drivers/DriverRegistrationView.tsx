import React, { useState } from 'react';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useRental } from '../../context/RentalContext';
import { BranchName } from '../../types';
import { normalizePersonName } from '../../utils/normalizePersonName';

export const DriverRegistrationView: React.FC = () => {
  const { currentBranch, registerDriver, setCurrentTab } = useRental();
  const [driver, setDriver] = useState({
    name: '',
    contactNumber: '',
    email: '',
    licenseNumber: '',
    branch: (currentBranch === 'All' ? 'Branch 1 - Main Hub' : currentBranch) as BranchName,
    emergencyContact: '',
    emergencyPhone: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const update = (field: 'name' | 'contactNumber' | 'email' | 'licenseNumber' | 'emergencyContact' | 'emergencyPhone' | 'notes', value: string) => {
    setDriver((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = normalizePersonName(driver.name);
    if (!name || !driver.contactNumber.trim() || !driver.licenseNumber.trim()) return;

    const result = registerDriver({ ...driver, name });
    if (!result.success) {
      setError(result.error || 'Could not register this driver.');
      return;
    }
    setCurrentTab('drivers');
  };

  const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--logo-primary-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--logo-primary-strong)]/20';
  const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-700';

  return (
    <section className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 font-display">New Driver Enrollment</h1>
          <p className="mt-1 text-sm text-slate-500">Enter the driver's details to create a profile in the directory.</p>
        </div>
        <button
          type="button"
          onClick={() => setCurrentTab('drivers')}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Driver List
        </button>
      </div>

      <form onSubmit={submit} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <UserPlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">Driver Profile</h2>
            <p className="text-xs text-slate-500">Fields marked * are required.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <label className={labelClass} htmlFor="driver-name">Driver Full Name *</label>
            <input
              id="driver-name"
              className={inputClass}
              type="text"
              autoComplete="name"
              maxLength={100}
              required
              value={driver.name}
              onChange={(event) => update('name', event.target.value)}
              onBlur={() => update('name', normalizePersonName(driver.name))}
              placeholder="e.g. Roberto Gomez"
            />
            <p className="mt-1.5 text-xs text-slate-500">Extra spaces are removed and names are capitalized when saved.</p>
          </div>
          <div>
            <label className={labelClass} htmlFor="driver-contact">Mobile Contact *</label>
            <input id="driver-contact" className={inputClass} type="tel" autoComplete="tel" required value={driver.contactNumber} onChange={(event) => update('contactNumber', event.target.value)} placeholder="e.g. 0917-882-9901" />
          </div>
          <div>
            <label className={labelClass} htmlFor="driver-license">Driver License Number *</label>
            <input id="driver-license" className={inputClass} required value={driver.licenseNumber} onChange={(event) => update('licenseNumber', event.target.value)} placeholder="e.g. N01-18-994821" />
          </div>
          <div>
            <label className={labelClass} htmlFor="driver-branch">Assigned Home Branch</label>
            <select id="driver-branch" className={inputClass} value={driver.branch} onChange={(event) => setDriver((current) => ({ ...current, branch: event.target.value as BranchName }))}>
              <option value="Branch 1 - Main Hub">Branch 1 - Main Hub</option>
              <option value="Branch 2 - Metro Station">Branch 2 - Metro Station</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="emergency-contact">Emergency Contact Person</label>
            <input id="emergency-contact" className={inputClass} value={driver.emergencyContact} onChange={(event) => update('emergencyContact', event.target.value)} placeholder="e.g. Gina Gomez (Spouse)" />
          </div>
          <div>
            <label className={labelClass} htmlFor="emergency-phone">Emergency Phone</label>
            <input id="emergency-phone" className={inputClass} type="tel" value={driver.emergencyPhone} onChange={(event) => update('emergencyPhone', event.target.value)} placeholder="e.g. 0917-882-9900" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="driver-notes">Notes / Operating Remarks</label>
            <input id="driver-notes" className={inputClass} value={driver.notes} onChange={(event) => update('notes', event.target.value)} placeholder="e.g. Delivery rider for local grocery store." />
          </div>
        </div>

        {error && <p role="alert" className="mx-5 mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:mx-6">{error}</p>}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={() => setCurrentTab('drivers')} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2">
            <UserPlus className="h-4 w-4" />
            Save Driver Profile
          </button>
        </div>
      </form>
    </section>
  );
};
