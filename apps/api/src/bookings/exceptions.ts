// apps/api/src/bookings/exceptions.ts
export class SeatsUnavailableError extends Error {
  constructor() {
    super('Not enough seats available on this flight');
    this.name = 'SeatsUnavailableError';
  }
}
