import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  BatteryItem, 
  UnitItem, 
  Driver, 
  RentalTransaction, 
  PaymentRecord, 
  ActivityLog, 
  SystemSettings, 
  UserRole, 
  BranchName, 
  RentalType,
  PaymentMethod,
  BatteryCondition,
  UnitCondition,
  BatteryStatus,
  UnitStatus,
  RewardTransaction,
  RewardVoucher
} from '../types';
import { 
  defaultSettings, 
  generateInitialBatteries, 
  initialUnits, 
  initialDrivers, 
  initialRentals, 
  initialPayments, 
  initialActivities 
} from '../data/mockData';
import { normalizePersonName } from '../utils/normalizePersonName';
import { validateDriverRegistration } from '../utils/driverValidation';

export const MIN_BATTERY_READY_SOC = 85;

interface RentalContextType {
  // Data
  batteries: BatteryItem[];
  units: UnitItem[];
  drivers: Driver[];
  rentals: RentalTransaction[];
  payments: PaymentRecord[];
  activities: ActivityLog[];
  settings: SystemSettings;
  rewardTransactions: RewardTransaction[];
  rewardVouchers: RewardVoucher[];
  printRewardVoucher: (voucherId: string) => void;
  redeemRewardVoucher: (voucherId: string) => { success: boolean; error?: string };
  
  // Navigation & User State
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  dashboardDrilldown: { status?: string; date?: string } | null;
  setDashboardDrilldown: (filter: { status?: string; date?: string } | null) => void;
  currentRole: UserRole;
  isAuthenticated: boolean;
  signIn: (role: UserRole, branch: 'All' | BranchName, staffName?: string) => void;
  signOut: () => void;
  currentBranch: 'All' | BranchName;
  setCurrentBranch: (branch: 'All' | BranchName) => void;
  currentUser: string;
  
  // Modals
  activeVoucherModal: RentalTransaction | null;
  setActiveVoucherModal: (rental: RentalTransaction | null) => void;
  activeReceiptModal: PaymentRecord | null;
  setActiveReceiptModal: (payment: PaymentRecord | null) => void;
  activeRentalDetailModal: RentalTransaction | null;
  setActiveRentalDetailModal: (rental: RentalTransaction | null) => void;
  activeDriverProfileModal: Driver | null;
  setActiveDriverProfileModal: (driver: Driver | null) => void;
  
  // Workflows
  createRental: (data: {
    driverId: string;
    rentalType: RentalType;
    batteryId?: string;
    unitId?: string;
    rentalDays: number;
    expectedReturnDate: string;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    remarks?: string;
  }) => { success: boolean; rental?: RentalTransaction; error?: string };

  cancelRental: (rentalId: string) => { success: boolean; rental?: RentalTransaction; error?: string };

  releaseBattery: (data: {
    voucherNumber: string;
    startingSoc: number;
    notes?: string;
  }) => { success: boolean; error?: string; rental?: RentalTransaction };

  returnBattery: (data: {
    batteryCode: string;
    endingSoc: number;
    condition: BatteryCondition;
    damageReport?: string;
    remarks?: string;
  }) => { success: boolean; error?: string; rental?: RentalTransaction; rewardPointsGained?: number; vouchersEarned?: number; remainingRewardPoints?: number };

  releaseUnit: (data: {
    voucherNumber: string;
    conditionNotes?: string;
  }) => { success: boolean; error?: string; rental?: RentalTransaction };

  returnUnit: (data: {
    unitCode: string;
    condition: UnitCondition;
    damageReport?: string;
    remarks?: string;
  }) => { success: boolean; error?: string; rental?: RentalTransaction };

  recordPayment: (data: {
    transactionId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    notes?: string;
  }) => { success: boolean; error?: string; payment?: PaymentRecord };

  registerDriver: (driverData: {
    name: string;
    contactNumber: string;
    email?: string;
    licenseNumber: string;
    branch: BranchName;
    emergencyContact: string;
    emergencyPhone: string;
    notes?: string;
  }) => { success: boolean; driver?: Driver; error?: string };

  updateDriver: (id: string, updates: Partial<Driver>) => void;
  updateBatteryStatus: (id: string, status: BatteryStatus, condition?: BatteryCondition, damageNotes?: string) => void;
  sendBatteryToCharging: (id: string) => void;
  updateUnitStatus: (id: string, status: UnitStatus, condition?: UnitCondition, remarks?: string) => void;
  flagRentalIssue: (rentalId: string, reason: string) => void;
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  resetToDefaultData: () => void;
  exportReportToCSV: (filename: string, rows: Record<string, any>[]) => void;
}

const RentalContext = createContext<RentalContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_PREFIX = 'bxuev_rental_system_v1_';
const getLocalTimestamp = () => {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

export const RentalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const rewardHistoryInitialized = useRef(Boolean(localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'reward-transactions')));
  // Load initial from localStorage or defaults
  const [batteries, setBatteries] = useState<BatteryItem[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'batteries');
    return saved ? JSON.parse(saved) : generateInitialBatteries();
  });

  const [units, setUnits] = useState<UnitItem[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'units');
    return saved ? JSON.parse(saved) : initialUnits;
  });

  const [drivers, setDrivers] = useState<Driver[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'drivers');
    return saved ? JSON.parse(saved) : initialDrivers;
  });

  const [rentals, setRentals] = useState<RentalTransaction[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'rentals');
    return saved ? JSON.parse(saved) : initialRentals;
  });

  const [payments, setPayments] = useState<PaymentRecord[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'payments');
    return saved ? JSON.parse(saved) : initialPayments;
  });

  const [activities, setActivities] = useState<ActivityLog[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'activities');
    return saved ? JSON.parse(saved) : initialActivities;
  });

  const [settings, setSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'settings');
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  const [rewardTransactions, setRewardTransactions] = useState<RewardTransaction[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'reward-transactions');
    return saved ? JSON.parse(saved) : [];
  });
  const [rewardVouchers, setRewardVouchers] = useState<RewardVoucher[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + 'reward-vouchers');
    return saved ? JSON.parse(saved) : [];
  });

  // User and navigation state
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [dashboardDrilldown, setDashboardDrilldown] = useState<{ status?: string; date?: string } | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('Cashier');
  const [currentStaffName, setCurrentStaffName] = useState('Maria Santos');
  const [currentBranch, setCurrentBranch] = useState<'All' | BranchName>('All');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const signIn = (role: UserRole, branch: 'All' | BranchName, staffName?: string) => {
    setCurrentRole(role);
    setCurrentStaffName(staffName?.trim() || 'Staff Member');
    setCurrentBranch(branch);
    setCurrentTab(role === 'Battery Releasing Officer' ? 'active-rentals' : 'dashboard');
    setIsAuthenticated(true);
  };

  const signOut = () => {
    setIsAuthenticated(false);
    setCurrentTab('dashboard');
    setCurrentBranch('All');
  };

  const currentUser = `${currentStaffName} (${currentRole})`;

  // Modals
  const [activeVoucherModal, setActiveVoucherModal] = useState<RentalTransaction | null>(null);
  const [activeReceiptModal, setActiveReceiptModal] = useState<PaymentRecord | null>(null);
  const [activeRentalDetailModal, setActiveRentalDetailModal] = useState<RentalTransaction | null>(null);
  const [activeDriverProfileModal, setActiveDriverProfileModal] = useState<Driver | null>(null);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'batteries', JSON.stringify(batteries));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'units', JSON.stringify(units));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'drivers', JSON.stringify(drivers));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'rentals', JSON.stringify(rentals));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'payments', JSON.stringify(payments));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'activities', JSON.stringify(activities));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'settings', JSON.stringify(settings));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'reward-transactions', JSON.stringify(rewardTransactions));
      localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + 'reward-vouchers', JSON.stringify(rewardVouchers));
    } catch (e) {
      console.warn('Could not save to localStorage', e);
    }
  }, [batteries, units, drivers, rentals, payments, activities, settings, rewardTransactions, rewardVouchers]);

  useEffect(() => {
    if (rewardHistoryInitialized.current) return;
    rewardHistoryInitialized.current = true;

    const completedBatteryReturns = rentals
      .filter(rental => rental.status === 'Completed' && rental.batteryId && rental.returnDateTime && Number.isFinite(rental.endingSoc) && rental.endingSoc! >= 0 && rental.endingSoc! <= 100)
      .sort((a, b) => (a.returnDateTime || '').localeCompare(b.returnDateTime || ''));
    const progressByDriver = new Map<string, number>(drivers.map(driver => [driver.id, 0] as [string, number]));
    const migratedTransactions: RewardTransaction[] = [];
    const migratedVouchers: RewardVoucher[] = [];

    completedBatteryReturns.forEach((rental, index) => {
      const previousPoints = progressByDriver.get(rental.driverId) ?? 0;
      const totalPoints = previousPoints + (rental.endingSoc || 0);
      const voucherCount = Math.floor(totalPoints / 100);
      const remainingPoints = totalPoints % 100;
      const timestamp = Date.parse(rental.returnDateTime || '') || Date.now() + index;
      const earnedVouchers = Array.from({ length: voucherCount }, (_, voucherIndex) => ({
        id: `BXV-${timestamp}-${voucherIndex + 1}-${Math.floor(100 + Math.random() * 900)}`,
        driverId: rental.driverId,
        driverName: rental.driverName,
        earnedAt: rental.returnDateTime || rental.actualReturnDate || '',
        status: 'AVAILABLE' as const
      }));
      migratedVouchers.push(...earnedVouchers);
      migratedTransactions.push({
        id: `RWD-${rental.id}`,
        driverId: rental.driverId,
        driverName: rental.driverName,
        rentalId: rental.id,
        returnedBatteryPercentage: rental.endingSoc || 0,
        rewardPointsEarned: rental.endingSoc || 0,
        previousAccumulatedPoints: previousPoints,
        updatedAccumulatedPoints: remainingPoints,
        date: rental.returnDateTime || rental.actualReturnDate || '',
        voucherIds: earnedVouchers.map(voucher => voucher.id)
      });
      progressByDriver.set(rental.driverId, remainingPoints);
    });

    if (migratedTransactions.length > 0) {
      setDrivers(prev => prev.map(driver => progressByDriver.has(driver.id)
        ? { ...driver, currentRewardPoints: progressByDriver.get(driver.id) ?? 0 }
        : driver));
      setRewardTransactions(migratedTransactions.reverse());
      setRewardVouchers(migratedVouchers.reverse());
    }
  }, [rentals, drivers]);

  const addActivity = (type: ActivityLog['type'], description: string, relatedId?: string, branch?: BranchName) => {
    const newAct: ActivityLog = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      description,
      actor: currentUser.split(' ')[0] + ' ' + (currentUser.split(' ')[1] || ''),
      role: currentRole,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      branch: branch || (currentBranch === 'All' ? 'Branch 1 - Main Hub' : currentBranch),
      relatedId
    };
    setActivities(prev => [newAct, ...prev]);
  };

  // 1. Create Rental Workflow
  const createRental = (data: {
    driverId: string;
    rentalType: RentalType;
    batteryId?: string;
    unitId?: string;
    rentalDays: number;
    expectedReturnDate: string;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    remarks?: string;
  }) => {
    const driver = drivers.find(d => d.id === data.driverId);
    if (!driver) return { success: false, error: 'Driver profile not found.' };
    if (!Number.isFinite(data.amountPaid) || data.amountPaid <= 0) {
      return { success: false, error: 'A payment greater than ₱0 is required to create a rental.' };
    }

    const existingDriverRental = rentals.find(rental =>
      rental.driverId === driver.id && (rental.status === 'Reserved' || rental.status === 'Active'),
    );
    if (existingDriverRental) {
      return {
        success: false,
        error: `Driver ${driver.name} already has an open rental (${existingDriverRental.id}). Complete or cancel it before creating another.`,
      };
    }

    const selectedBattery = data.batteryId ? batteries.find(b => b.id === data.batteryId) : undefined;
    const selectedUnit = data.unitId ? units.find(u => u.id === data.unitId) : undefined;

    if (data.rentalType === 'Battery' || data.rentalType === 'Combined') {
      if (!selectedBattery) return { success: false, error: 'Please select an available battery.' };
      if (selectedBattery.status !== 'Available') return { success: false, error: `Battery ${selectedBattery.code} is currently ${selectedBattery.status}.` };
    }

    if (data.rentalType === 'Unit' || data.rentalType === 'Combined') {
      if (!selectedUnit) return { success: false, error: 'Please select an available EV unit.' };
      if (selectedUnit.status !== 'Available') return { success: false, error: `Unit ${selectedUnit.code} is currently ${selectedUnit.status}.` };
    }

    // Rate calculations
    let baseRate = 0;
    if (data.rentalType === 'Battery' && selectedBattery) {
      baseRate = settings.batteryDailyRate * data.rentalDays;
    } else if (data.rentalType === 'Unit' && selectedUnit) {
      const daily = selectedUnit.unitType === 'E-bike' ? settings.ebikeDailyRate :
                    selectedUnit.unitType === 'E-bus' ? settings.ebusDailyRate : settings.ecargoDailyRate;
      baseRate = daily * data.rentalDays;
    } else if (data.rentalType === 'Combined' && selectedBattery && selectedUnit) {
      const batDaily = settings.batteryDailyRate;
      const unitDaily = selectedUnit.unitType === 'E-bike' ? settings.ebikeDailyRate :
                        selectedUnit.unitType === 'E-bus' ? settings.ebusDailyRate : settings.ecargoDailyRate;
      const subtotal = (batDaily + unitDaily) * data.rentalDays;
      const bundleDiscount = subtotal * (settings.bundleDiscountPercent / 100);
      baseRate = subtotal - bundleDiscount;
    }

    // Reward points are voucher progress only and never change rental pricing.
    const loyaltyDiscountAmount = 0;
    const totalAmountDue = Number(baseRate.toFixed(2));
    const amountPaid = Math.min(totalAmountDue, Math.max(0, data.amountPaid));
    const remainingBalance = Number((totalAmountDue - amountPaid).toFixed(2));
    const paymentStatus = remainingBalance <= 0 ? 'Paid' : amountPaid > 0 ? 'Partially Paid' : 'Unpaid';

    const branch = selectedBattery?.branch || selectedUnit?.branch || driver.branch;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const rentalId = `TRX-${new Date().getFullYear()}-0${randomSuffix}`;
    const voucherNumber = `VCH-${Math.floor(10000 + Math.random() * 90000)}`;

    const newRental: RentalTransaction = {
      id: rentalId,
      voucherNumber,
      driverId: driver.id,
      driverName: driver.name,
      driverPhone: driver.contactNumber,
      rentalType: data.rentalType,
      batteryId: selectedBattery?.id,
      batteryCode: selectedBattery?.code,
      batteryType: selectedBattery?.batteryType,
      unitId: selectedUnit?.id,
      unitCode: selectedUnit?.code,
      unitType: selectedUnit?.unitType,
      unitModel: selectedUnit?.modelName,
      branch,
      rentalDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      expectedReturnDate: data.expectedReturnDate,
      status: 'Reserved', // Crucial rule: Not Active until physical release by releasing officer!
      baseRentalFee: baseRate,
      loyaltyDiscountAmount,
      totalAmountDue,
      amountPaid,
      remainingBalance,
      paymentStatus,
      paymentMethod: data.paymentMethod,
      paymentReference: data.referenceNumber,
      cashierName: currentUser,
      remarks: data.remarks || 'Standard rental contract issued.'
    };

    // Update Battery Status to Reserved
    if (selectedBattery) {
      setBatteries(prev => prev.map(b => b.id === selectedBattery.id ? {
        ...b,
        status: 'Reserved',
        currentDriverId: driver.id,
        currentDriverName: driver.name,
        currentRentalId: rentalId,
        lastUpdated: 'Just now'
      } : b));
    }

    // Update Unit Status to Reserved
    if (selectedUnit) {
      setUnits(prev => prev.map(u => u.id === selectedUnit.id ? {
        ...u,
        status: 'Reserved',
        currentDriverId: driver.id,
        currentDriverName: driver.name,
        currentRentalId: rentalId
      } : u));
    }

    // Update Driver Active Rental
    setDrivers(prev => prev.map(d => d.id === driver.id ? {
      ...d,
      activeRentalId: rentalId
    } : d));

    // Record initial payment record if paid
    if (amountPaid > 0) {
      const payRecord: PaymentRecord = {
        id: `PAY-${Date.now().toString().slice(-6)}`,
        transactionId: rentalId,
        voucherNumber,
        driverId: driver.id,
        driverName: driver.name,
        rentalType: data.rentalType,
        amountDue: totalAmountDue,
        amountPaid,
        balance: remainingBalance,
        paymentDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
        paymentMethod: data.paymentMethod,
        referenceNumber: data.referenceNumber || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
        collector: currentUser,
        paymentStatus,
        branch,
        notes: remainingBalance === 0 ? 'Full payment received at reservation checkout' : `Downpayment recorded. Remaining balance: ₱${remainingBalance}`
      };
      setPayments(prev => [payRecord, ...prev]);
    }

    setRentals(prev => [newRental, ...prev]);
    addActivity('Rental Created', `Created rental reservation ${voucherNumber} for ${driver.name} (${data.rentalType})`, rentalId, branch);

    // Open voucher modal immediately so employee can print or present to driver
    setActiveVoucherModal(newRental);

    return { success: true, rental: newRental };
  };

  const cancelRental = (rentalId: string) => {
    const rental = rentals.find(item => item.id === rentalId);
    if (!rental) return { success: false, error: 'Reservation not found.' };
    if (rental.status !== 'Reserved') {
      return { success: false, error: 'Only reserved rentals can be cancelled.' };
    }

    const refundAmount = Number(Math.max(0, rental.amountPaid).toFixed(2));
    const cancelledRental: RentalTransaction = {
      ...rental,
      status: 'Cancelled',
      remainingBalance: 0,
      refundStatus: refundAmount > 0 ? 'Pending' : undefined,
      refundAmount: refundAmount > 0 ? refundAmount : undefined,
      remarks: refundAmount > 0
        ? `${rental.remarks || ''}${rental.remarks ? ' | ' : ''}Reservation cancelled; refund of ₱${refundAmount.toFixed(2)} pending.`
        : `${rental.remarks || ''}${rental.remarks ? ' | ' : ''}Reservation cancelled.`
    };

    setRentals(prev => prev.map(item => item.id === rentalId ? cancelledRental : item));
    if (rental.batteryId) {
      setBatteries(prev => prev.map(battery => battery.id === rental.batteryId && battery.status === 'Reserved' && (!battery.currentRentalId || battery.currentRentalId === rentalId)
        ? { ...battery, status: 'Available', currentRentalId: undefined, currentDriverId: undefined, currentDriverName: undefined, lastUpdated: 'Just now' }
        : battery));
    }
    if (rental.unitId) {
      setUnits(prev => prev.map(unit => unit.id === rental.unitId && unit.status === 'Reserved' && (!unit.currentRentalId || unit.currentRentalId === rentalId)
        ? { ...unit, status: 'Available', currentRentalId: undefined, currentDriverId: undefined, currentDriverName: undefined }
        : unit));
    }
    const hasAnotherOpenRental = rentals.some(item =>
      item.id !== rentalId && item.driverId === rental.driverId && (item.status === 'Reserved' || item.status === 'Active'),
    );
    setDrivers(prev => prev.map(driver => driver.id === rental.driverId && !hasAnotherOpenRental
      ? { ...driver, activeRentalId: undefined }
      : driver));

    addActivity('Rental Cancelled', `Cancelled reservation ${rental.voucherNumber} for ${rental.driverName}.`, rentalId, rental.branch);
    if (refundAmount > 0) {
      addActivity('Refund Requested', `Refund of ₱${refundAmount.toFixed(2)} requested for ${rental.voucherNumber} via ${rental.paymentMethod || 'original payment method'}.`, rentalId, rental.branch);
    }

    return { success: true, rental: cancelledRental };
  };

  // 2. Battery Release Workflow
  const releaseBattery = (data: {
    voucherNumber: string;
    startingSoc: number;
    notes?: string;
  }) => {
    const trimmed = data.voucherNumber.trim().toUpperCase();
    const rental = rentals.find(r => r.voucherNumber.toUpperCase() === trimmed || r.id.toUpperCase() === trimmed);
    if (!rental) return { success: false, error: `No rental transaction found for voucher "${data.voucherNumber}".` };
    
    if (rental.status === 'Active') {
      return { success: false, error: `This rental (${rental.voucherNumber}) has already been released on ${rental.releaseDateTime}.` };
    }
    if (rental.status === 'Completed' || rental.status === 'Cancelled') {
      return { success: false, error: `This rental is already ${rental.status.toLowerCase()}. Cannot release.` };
    }
    if (rental.amountPaid <= 0) {
      return { success: false, error: 'Record at least a partial payment before releasing this battery.' };
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    // Update Rental
    const updatedRental: RentalTransaction = {
      ...rental,
      status: 'Active',
      startingSoc: data.startingSoc,
      releaseOfficer: currentUser,
      releaseDateTime: now,
      remarks: data.notes ? `${rental.remarks || ''} | Release note: ${data.notes}` : rental.remarks
    };

    setRentals(prev => prev.map(r => r.id === rental.id ? updatedRental : r));

    // Update Battery
    if (rental.batteryId) {
      setBatteries(prev => prev.map(b => {
        if (b.id === rental.batteryId) {
          const newHistory = [
            {
              id: `log-${Date.now()}`,
              date: now,
              type: 'rental_start' as const,
              soc: data.startingSoc,
              driverName: rental.driverName,
              transactionId: rental.id,
              notes: `Released at ${data.startingSoc}% SOC by ${currentUser}`,
              recordedBy: currentUser
            },
            ...b.socHistory
          ];
          return {
            ...b,
            status: 'Rented',
            soc: data.startingSoc,
            releaseDateTime: now,
            currentDriverId: rental.driverId,
            currentDriverName: rental.driverName,
            currentRentalId: rental.id,
            lastUpdated: 'Just now',
            socHistory: newHistory
          };
        }
        return b;
      }));
    }

    // Update Unit if combined
    if (rental.unitId) {
      setUnits(prev => prev.map(u => u.id === rental.unitId ? {
        ...u,
        status: 'Rented',
        currentDriverId: rental.driverId,
        currentDriverName: rental.driverName,
        currentRentalId: rental.id
      } : u));
    }

    addActivity('Battery Released', `Released ${rental.batteryCode || 'Battery'} for voucher ${rental.voucherNumber} to ${rental.driverName}. Starting SOC: ${data.startingSoc}%`, rental.id, rental.branch);

    return { success: true, rental: updatedRental };
  };

  // 3. Battery Return Workflow
  const returnBattery = (data: {
    batteryCode: string;
    endingSoc: number;
    condition: BatteryCondition;
    damageReport?: string;
    remarks?: string;
  }) => {
    const trimmed = data.batteryCode.trim().toUpperCase();
    const battery = batteries.find(b => b.code.toUpperCase() === trimmed || b.id.toUpperCase() === trimmed);
    if (!battery) return { success: false, error: `Battery code "${data.batteryCode}" not found in inventory.` };

    const rental = rentals.find(r => r.batteryId === battery.id && r.status === 'Active');
    if (!rental) {
      return { success: false, error: `Battery ${battery.code} is currently ${battery.status} with no active rental on record.` };
    }

    if (!Number.isFinite(data.endingSoc) || data.endingSoc < 0 || data.endingSoc > 100) {
      return { success: false, error: 'Returned battery percentage must be between 0% and 100%.' };
    }
    const rewardReturnKey = LOCAL_STORAGE_KEY_PREFIX + `reward-return-${rental.id}`;
    if (rewardTransactions.some(transaction => transaction.rentalId === rental.id) || localStorage.getItem(rewardReturnKey)) {
      return { success: false, error: 'Reward points have already been recorded for this rental.' };
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    localStorage.setItem(rewardReturnKey, now);

    // Determine post-return battery status
    let nextBatteryStatus: BatteryStatus = 'Available';
    if (data.condition === 'Damaged') {
      nextBatteryStatus = 'Damaged';
    } else if (data.condition === 'Needs Inspection') {
      nextBatteryStatus = 'Maintenance';
    } else if (data.endingSoc < MIN_BATTERY_READY_SOC) {
      nextBatteryStatus = 'Charging';
    }

    // Update Battery
    setBatteries(prev => prev.map(b => {
      if (b.id === battery.id) {
        const newHistory = [
          {
            id: `log-${Date.now()}`,
            date: now,
            type: 'rental_end' as const,
            soc: data.endingSoc,
            driverName: rental.driverName,
            transactionId: rental.id,
            notes: `Returned with ${data.endingSoc}% SOC. Condition: ${data.condition}. ${data.damageReport || ''}`,
            recordedBy: currentUser
          },
          ...b.socHistory
        ];
        return {
          ...b,
          status: nextBatteryStatus,
          condition: data.condition,
          soc: data.endingSoc,
          returnDateTime: now,
          currentDriverId: undefined,
          currentDriverName: undefined,
          currentRentalId: undefined,
          damageNotes: data.damageReport || b.damageNotes,
          lastUpdated: 'Just now',
          socHistory: newHistory
        };
      }
      return b;
    }));

    // Update Driver reward progress only after a successful battery return.
    const driver = drivers.find(d => d.id === rental.driverId);
    let vouchersCreated: RewardVoucher[] = [];
    let remainingRewardPoints = 0;
    if (driver) {
      const previousPoints = Math.max(0, driver.currentRewardPoints ?? 0);
      const totalPoints = previousPoints + data.endingSoc;
      const voucherCount = Math.floor(totalPoints / 100);
      remainingRewardPoints = totalPoints % 100;
      const rewardCycleTime = Date.now();
      vouchersCreated = Array.from({ length: voucherCount }, (_, index) => ({
        id: `BXV-${rewardCycleTime}-${index + 1}-${Math.floor(100 + Math.random() * 900)}`,
        driverId: driver.id,
        driverName: driver.name,
        earnedAt: now,
        status: 'AVAILABLE' as const
      }));
      const rewardEntry: RewardTransaction = {
        id: `RWD-${rewardCycleTime}-${Math.floor(100 + Math.random() * 900)}`,
        driverId: driver.id,
        driverName: driver.name,
        rentalId: rental.id,
        returnedBatteryPercentage: data.endingSoc,
        rewardPointsEarned: data.endingSoc,
        previousAccumulatedPoints: previousPoints,
        updatedAccumulatedPoints: remainingRewardPoints,
        date: now,
        voucherIds: vouchersCreated.map(voucher => voucher.id)
      };

      setDrivers(prev => prev.map(d => d.id === driver.id ? {
        ...d,
        totalRentalsCount: d.totalRentalsCount + 1,
        activeRentalId: undefined,
        currentRewardPoints: remainingRewardPoints
      } : d));
      setRewardTransactions(prev => [rewardEntry, ...prev]);
      if (vouchersCreated.length > 0) setRewardVouchers(prev => [...vouchersCreated, ...prev]);
    }

    // Update Rental
    const updatedRental: RentalTransaction = {
      ...rental,
      status: 'Completed',
      actualReturnDate: now,
      endingSoc: data.endingSoc,
      returnOfficer: currentUser,
      returnDateTime: now,
      returnCondition: data.condition,
      damageReport: data.damageReport,
      remarks: data.remarks ? `${rental.remarks || ''} | Return: ${data.remarks}` : rental.remarks
    };

    setRentals(prev => prev.map(r => r.id === rental.id ? updatedRental : r));

    // If unit was rented together and not returned separately, also free the unit
    if (rental.unitId) {
      setUnits(prev => prev.map(u => u.id === rental.unitId ? {
        ...u,
        status: data.condition === 'Damaged' ? 'Maintenance' : 'Available',
        currentDriverId: undefined,
        currentDriverName: undefined,
        currentRentalId: undefined
      } : u));
    }

    addActivity('Battery Returned', `Received ${battery.code} from ${rental.driverName}. Ending SOC: ${data.endingSoc}%. Status set to ${nextBatteryStatus}.`, rental.id, rental.branch);

    return {
      success: true,
      rental: updatedRental,
      rewardPointsGained: data.endingSoc,
      vouchersEarned: vouchersCreated.length,
      remainingRewardPoints
    };
  };

  // 4. Unit Release Workflow
  const releaseUnit = (data: { voucherNumber: string; conditionNotes?: string }) => {
    const trimmed = data.voucherNumber.trim().toUpperCase();
    const rental = rentals.find(r => r.voucherNumber.toUpperCase() === trimmed || r.id.toUpperCase() === trimmed);
    if (!rental) return { success: false, error: `Voucher "${data.voucherNumber}" not found.` };
    if (!rental.unitId) return { success: false, error: 'This rental does not include an EV unit.' };
    if (rental.amountPaid <= 0) {
      return { success: false, error: 'Record at least a partial payment before releasing this EV unit.' };
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const updatedRental: RentalTransaction = {
      ...rental,
      status: 'Active',
      releaseOfficer: currentUser,
      releaseDateTime: now,
      remarks: data.conditionNotes ? `${rental.remarks || ''} | Unit release: ${data.conditionNotes}` : rental.remarks
    };

    setRentals(prev => prev.map(r => r.id === rental.id ? updatedRental : r));

    setUnits(prev => prev.map(u => u.id === rental.unitId ? {
      ...u,
      status: 'Rented',
      currentDriverId: rental.driverId,
      currentDriverName: rental.driverName,
      currentRentalId: rental.id
    } : u));

    addActivity('Unit Released', `Released EV Unit ${rental.unitCode} for voucher ${rental.voucherNumber} to ${rental.driverName}.`, rental.id, rental.branch);

    return { success: true, rental: updatedRental };
  };

  // 5. Unit Return Workflow
  const returnUnit = (data: { unitCode: string; condition: UnitCondition; damageReport?: string; remarks?: string }) => {
    const trimmed = data.unitCode.trim().toUpperCase();
    const unit = units.find(u => u.code.toUpperCase() === trimmed || u.id.toUpperCase() === trimmed);
    if (!unit) return { success: false, error: `Unit "${data.unitCode}" not found.` };

    const rental = rentals.find(r => r.unitId === unit.id && r.status === 'Active');
    if (!rental) return { success: false, error: `Unit ${unit.code} does not have an active rental.` };

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const nextStatus: UnitStatus = (data.condition === 'Maintenance Required' || data.condition === 'Fair') ? 'Maintenance' : 'Available';

    setUnits(prev => prev.map(u => u.id === unit.id ? {
      ...u,
      status: nextStatus,
      condition: data.condition,
      currentDriverId: undefined,
      currentDriverName: undefined,
      currentRentalId: undefined,
      remarks: data.damageReport || data.remarks || u.remarks
    } : u));

    const updatedRental: RentalTransaction = {
      ...rental,
      status: 'Completed',
      actualReturnDate: now,
      returnOfficer: currentUser,
      returnDateTime: now,
      returnCondition: data.condition,
      damageReport: data.damageReport,
      remarks: data.remarks ? `${rental.remarks || ''} | Unit return: ${data.remarks}` : rental.remarks
    };

    setRentals(prev => prev.map(r => r.id === rental.id ? updatedRental : r));

    // Also close driver active rental
    setDrivers(prev => prev.map(d => d.id === rental.driverId ? {
      ...d,
      activeRentalId: undefined,
      totalRentalsCount: d.totalRentalsCount + 1
    } : d));

    addActivity('Unit Returned', `Received unit ${unit.code} from ${rental.driverName}. Status: ${nextStatus}.`, rental.id, rental.branch);

    return { success: true, rental: updatedRental };
  };

  // 6. Record Payment
  const recordPayment = (data: {
    transactionId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
    notes?: string;
  }) => {
    const rental = rentals.find(r => r.id === data.transactionId || r.voucherNumber === data.transactionId);
    if (!rental) return { success: false, error: 'Rental transaction not found.' };

    const amount = Number(data.amount);
    if (isNaN(amount) || amount <= 0) return { success: false, error: 'Please enter a valid payment amount.' };
    if (amount > rental.remainingBalance) {
      return { success: false, error: `Payment cannot exceed the remaining balance of ₱${rental.remainingBalance.toFixed(2)}.` };
    }

    const newAmountPaid = Number((rental.amountPaid + amount).toFixed(2));
    const newRemainingBalance = Number(Math.max(0, rental.totalAmountDue - newAmountPaid).toFixed(2));
    const newPaymentStatus: RentalTransaction['paymentStatus'] = newRemainingBalance <= 0 ? 'Paid' : 'Partially Paid';

    const updatedRental: RentalTransaction = {
      ...rental,
      amountPaid: newAmountPaid,
      remainingBalance: newRemainingBalance,
      paymentStatus: newPaymentStatus
    };

    setRentals(prev => prev.map(r => r.id === rental.id ? updatedRental : r));

    const paymentRecord: PaymentRecord = {
      id: `PAY-${Date.now().toString().slice(-6)}`,
      transactionId: rental.id,
      voucherNumber: rental.voucherNumber,
      driverId: rental.driverId,
      driverName: rental.driverName,
      rentalType: rental.rentalType,
      amountDue: rental.totalAmountDue,
      amountPaid: amount,
      balance: newRemainingBalance,
      paymentDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      paymentMethod: data.paymentMethod,
      referenceNumber: data.referenceNumber || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
      collector: currentUser,
      paymentStatus: newPaymentStatus,
      branch: rental.branch,
      notes: data.notes || (newRemainingBalance === 0 ? 'Account settled in full.' : `Remaining balance: ₱${newRemainingBalance}`)
    };

    setPayments(prev => [paymentRecord, ...prev]);
    addActivity('Payment Recorded', `Received ₱${amount.toFixed(2)} via ${data.paymentMethod} for ${rental.voucherNumber} (${newPaymentStatus})`, rental.id, rental.branch);

    // Open receipt modal automatically
    setActiveReceiptModal(paymentRecord);

    return { success: true, payment: paymentRecord };
  };

  // 7. Register Driver
  const registerDriver = (driverData: {
    name: string;
    contactNumber: string;
    email?: string;
    licenseNumber: string;
    branch: BranchName;
    emergencyContact: string;
    emergencyPhone: string;
    notes?: string;
  }) => {
    const validationError = validateDriverRegistration(driverData, drivers);
    if (validationError) return { success: false, error: validationError };

    const normalizedName = normalizePersonName(driverData.name);
    const newId = `DRV-${1000 + drivers.length + 1}`;
    const newDriver: Driver = {
      id: newId,
      name: normalizedName,
      contactNumber: driverData.contactNumber.trim(),
      email: driverData.email?.trim() || `${normalizedName.toLowerCase().replace(/\s+/g, '.')}@email.com`,
      licenseNumber: driverData.licenseNumber.trim().toUpperCase(),
      registrationDate: new Date().toISOString().split('T')[0],
      branch: driverData.branch,
      emergencyContact: driverData.emergencyContact.trim() ? normalizePersonName(driverData.emergencyContact) : '',
      emergencyPhone: driverData.emergencyPhone.trim(),
      totalRentalsCount: 0,
      currentRewardPoints: 0,
      notes: driverData.notes
    };

    setDrivers(prev => [newDriver, ...prev]);
    addActivity('Driver Registered', `Enrolled new driver ${newDriver.name} (${newDriver.id})`, newDriver.id, driverData.branch);

    return { success: true, driver: newDriver };
  };

  const updateDriver = (id: string, updates: Partial<Driver>) => {
    setDrivers(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  };

  const printRewardVoucher = (voucherId: string) => {
    const voucher = rewardVouchers.find(item => item.id === voucherId);
    if (!voucher || voucher.status === 'REDEEMED') return;
    const printedAt = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setRewardVouchers(prev => prev.map(item => item.id === voucherId
      ? { ...item, status: 'PRINTED', printedAt: item.printedAt || printedAt }
      : item));
  };

  const redeemRewardVoucher = (voucherId: string) => {
    if (currentRole !== 'Administrator') {
      return { success: false, error: 'Only an administrator can confirm voucher redemption.' };
    }
    const voucher = rewardVouchers.find(item => item.id === voucherId);
    if (!voucher) return { success: false, error: 'Voucher record was not found.' };
    const redemptionKey = LOCAL_STORAGE_KEY_PREFIX + `reward-redemption-${voucherId}`;
    if (voucher.status === 'REDEEMED' || localStorage.getItem(redemptionKey)) {
      return { success: false, error: 'This voucher has already been redeemed.' };
    }
    localStorage.setItem(redemptionKey, currentUser);
    setRewardVouchers(prev => prev.map(item => item.id === voucherId ? {
      ...item,
      status: 'REDEEMED',
      redeemedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      redeemedBy: currentUser
    } : item));
    return { success: true };
  };

  const updateBatteryStatus = (id: string, status: BatteryStatus, condition?: BatteryCondition, damageNotes?: string) => {
    const battery = batteries.find(item => item.id === id);
    if (
      status === 'Available' &&
      (!battery || battery.soc < MIN_BATTERY_READY_SOC || battery.status === 'Rented' || battery.status === 'Reserved')
    ) return;

    const nextCondition = condition || battery?.condition;
    const hasIssue = status === 'Damaged' || status === 'Maintenance' || nextCondition === 'Damaged' || nextCondition === 'Needs Inspection';
    const reportedAt = getLocalTimestamp();

    setBatteries(prev => prev.map(b => b.id === id ? {
      ...b,
      status,
      condition: condition || b.condition,
      damageNotes: damageNotes !== undefined ? damageNotes : b.damageNotes,
      issueReportedAt: hasIssue ? (b.issueReportedAt || reportedAt) : undefined,
      issueReportedBy: hasIssue ? (b.issueReportedBy || currentStaffName) : undefined,
      lastUpdated: 'Just now'
    } : b));
    addActivity('Inventory Update', `Updated battery status to ${status}`, id);
  };

  const sendBatteryToCharging = (id: string) => {
    const battery = batteries.find(item => item.id === id);
    if (!battery || battery.status === 'Rented' || battery.status === 'Reserved') return;

    setBatteries(prev => prev.map(b => b.id === id ? {
      ...b,
      status: 'Charging',
      lastUpdated: 'Just now',
      socHistory: [
        {
          id: `log-${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 16),
          type: 'charge_cycle',
          soc: b.soc,
          notes: 'Dispatched to Smart Charging Bay',
          recordedBy: currentUser
        },
        ...b.socHistory
      ]
    } : b));
    addActivity('Inventory Update', `Dispatched battery to charging dock`, id);
  };

  const updateUnitStatus = (id: string, status: UnitStatus, condition?: UnitCondition, remarks?: string) => {
    const unit = units.find(item => item.id === id);
    const nextCondition = condition || unit?.condition;
    const hasIssue = status === 'Maintenance' || status === 'Damaged' || nextCondition === 'Maintenance Required';
    const reportedAt = getLocalTimestamp();

    setUnits(prev => prev.map(u => u.id === id ? {
      ...u,
      status,
      condition: condition || u.condition,
      remarks: remarks !== undefined ? remarks : u.remarks,
      issueReportedAt: hasIssue ? (u.issueReportedAt || reportedAt) : undefined,
      issueReportedBy: hasIssue ? (u.issueReportedBy || currentStaffName) : undefined
    } : u));
    addActivity('Inventory Update', `Updated EV unit status to ${status}`, id);
  };

  const flagRentalIssue = (rentalId: string, reason: string) => {
    setRentals(prev => prev.map(r => r.id === rentalId ? {
      ...r,
      flaggedIssue: {
        isFlagged: true,
        reason,
        flaggedBy: currentUser,
        flaggedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
      }
    } : r));
    addActivity('Maintenance Flagged', `Flagged issue on rental ${rentalId}: ${reason}`, rentalId);
  };

  const updateSettings = (newSettings: Partial<SystemSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const resetToDefaultData = () => {
    setBatteries(generateInitialBatteries());
    setUnits(initialUnits);
    setDrivers(initialDrivers);
    setRentals(initialRentals);
    setPayments(initialPayments);
    setActivities(initialActivities);
    setSettings(defaultSettings);
    setRewardTransactions([]);
    setRewardVouchers([]);
    localStorage.clear();
  };

  const exportReportToCSV = (filename: string, rows: Record<string, any>[]) => {
    if (!rows || rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(','),
      ...rows.map(row => 
        headers.map(fieldName => {
          let val = row[fieldName];
          if (val === undefined || val === null) val = '';
          const str = String(val).replace(/"/g, '""');
          return `"${str}"`;
        }).join(',')
      )
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <RentalContext.Provider value={{
      batteries,
      units,
      drivers,
      rentals,
      payments,
      activities,
      settings,
      rewardTransactions,
      rewardVouchers,
      printRewardVoucher,
      redeemRewardVoucher,
      currentTab,
      setCurrentTab,
      dashboardDrilldown,
      setDashboardDrilldown,
      currentRole,
      isAuthenticated,
      signIn,
      signOut,
      currentBranch,
      setCurrentBranch,
      currentUser,
      activeVoucherModal,
      setActiveVoucherModal,
      activeReceiptModal,
      setActiveReceiptModal,
      activeRentalDetailModal,
      setActiveRentalDetailModal,
      activeDriverProfileModal,
      setActiveDriverProfileModal,
      createRental,
      cancelRental,
      releaseBattery,
      returnBattery,
      releaseUnit,
      returnUnit,
      recordPayment,
      registerDriver,
      updateDriver,
      updateBatteryStatus,
      sendBatteryToCharging,
      updateUnitStatus,
      flagRentalIssue,
      updateSettings,
      resetToDefaultData,
      exportReportToCSV
    }}>
      {children}
    </RentalContext.Provider>
  );
};

export const useRental = () => {
  const context = useContext(RentalContext);
  if (!context) throw new Error('useRental must be used within a RentalProvider');
  return context;
};
