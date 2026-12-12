export const filterLabels = {
  name: 'Event name',
  venue: 'Venue',
  category: 'Category',
  startDate: 'Start date',
  endDate: 'End date',
  minPrice: 'Minimum price',
  maxPrice: 'Maximum price'
};

const calendarDate = /^\d{4}-\d{2}-\d{2}$/;

export function readEventFilters(params) {
  return Object.fromEntries(Object.keys(filterLabels)
    .map(key => [key, (params.get(key) ?? '').trim()])
    .filter(([, value]) => value !== ''));
}

function dateBoundary(value, endOfDay = false) {
  if (!calendarDate.test(value)) return new Date(value);
  return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`);
}

function validDate(value) {
  const date = dateBoundary(value);
  if (!Number.isFinite(date.getTime())) return false;
  if (!calendarDate.test(value)) return true;
  const [year, month, day] = value.split('-').map(Number);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function validateEventFilters(filters) {
  const errors = {};
  for (const key of ['startDate', 'endDate']) {
    if (filters[key] && !validDate(filters[key])) errors[key] = `${filterLabels[key]} must be a valid date.`;
  }
  for (const key of ['minPrice', 'maxPrice']) {
    if (filters[key] !== undefined && (!Number.isFinite(Number(filters[key])) || Number(filters[key]) < 0)) {
      errors[key] = `${filterLabels[key]} must be a finite number greater than or equal to zero.`;
    }
  }
  if (filters.startDate && filters.endDate && !errors.startDate && !errors.endDate &&
      dateBoundary(filters.startDate) > dateBoundary(filters.endDate, true)) {
    errors.endDate = 'End date must be on or after the start date.';
  }
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && !errors.minPrice && !errors.maxPrice &&
      Number(filters.minPrice) > Number(filters.maxPrice)) {
    errors.maxPrice = 'Maximum price must be greater than or equal to the minimum price.';
  }
  return errors;
}

export function toApiFilters(filters) {
  const result = { ...filters };
  for (const key of ['startDate', 'endDate']) {
    if (result[key] && calendarDate.test(result[key])) {
      result[key] = dateBoundary(result[key], key === 'endDate').toISOString();
    }
  }
  return result;
}

export function dateInputValue(value = '') {
  if (!value || calendarDate.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
