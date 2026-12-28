import { RentalTransaction } from '../types';

export const hasPassedExpectedReturn = (rental: RentalTransaction, now = new Date()): boolean => {
  if (rental.status === 'Completed' || rental.status === 'Cancelled') return false;
  const expectedReturn = new Date(rental.expectedReturnDate.replace(' ', 'T'));
  return !Number.isNaN(expectedReturn.getTime()) && expectedReturn < now;
};
