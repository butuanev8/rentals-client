import { Driver } from '../types';

const normalizePhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.startsWith('63') ? `0${digits.slice(2)}` : digits;
};

export const isValidPhilippineMobileNumber = (value: string) => {
  const compact = value.trim().replace(/[\s()-]/g, '');
  return /^(?:09\d{9}|\+?639\d{9})$/.test(compact);
};

export const validateDriverRegistration = (
  driver: Pick<Driver, 'contactNumber' | 'licenseNumber' | 'emergencyPhone'>,
  existingDrivers: Driver[],
) => {
  if (!driver.licenseNumber.trim()) {
    return 'Enter the driver license number.';
  }
  if (!isValidPhilippineMobileNumber(driver.contactNumber)) {
    return 'Enter a valid Philippine mobile number, such as 0917-882-9901.';
  }
  if (driver.emergencyPhone.trim() && !isValidPhilippineMobileNumber(driver.emergencyPhone)) {
    return 'Enter a valid emergency mobile number, such as 0917-882-9901.';
  }

  const licenseKey = driver.licenseNumber.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (existingDrivers.some(existing =>
    existing.licenseNumber.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') === licenseKey
  )) {
    return 'A driver with this license number is already registered.';
  }

  const phoneKey = normalizePhone(driver.contactNumber);
  if (existingDrivers.some(existing => normalizePhone(existing.contactNumber) === phoneKey)) {
    return 'A driver with this phone number is already registered.';
  }
  return null;
};
