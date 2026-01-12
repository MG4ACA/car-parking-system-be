const ROLES = {
  ADMIN: 'admin',
  OPERATOR: 'operator',
  VIEWER: 'viewer',
};

const VEHICLE_TYPES = {
  MOTORCYCLE: 'Motorcycle/Bike',
  THREE_WHEEL: 'Three-wheel',
  CAR: 'Car (Standard)',
  SUV: 'SUV/Large Vehicle/Van',
  TRUCK: 'Truck/Commercial',
  OTHER: 'Others',
};

const PARKING_SESSION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
};

const PAYMENT_STATUS = {
  PAID: 'paid',
  UNPAID: 'unpaid',
};

const ALERT_TYPES = {
  OVERSTAY: 'overstay',
  FULL: 'full',
  LOW_CAPACITY: 'low_capacity',
};

const STATION_TYPES = {
  ENTRY: 'entry',
  EXIT: 'exit',
};

module.exports = {
  ROLES,
  VEHICLE_TYPES,
  PARKING_SESSION_STATUS,
  PAYMENT_STATUS,
  ALERT_TYPES,
  STATION_TYPES,
};
