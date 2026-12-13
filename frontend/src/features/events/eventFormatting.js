export const eventDate = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  hour: 'numeric', minute: '2-digit'
});

const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0
});
const fractionalRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const seatCount = new Intl.NumberFormat('en-IN');

export function formatRupees(amount) {
  return (Number.isInteger(amount) ? wholeRupees : fractionalRupees).format(amount);
}

export function formatPaise(paise) {
  const fraction = paise % 100;
  const rupees = wholeRupees.format((paise - fraction) / 100);
  return fraction ? `${rupees}.${String(fraction).padStart(2, '0')}` : rupees;
}

// Five or fewer remaining seats use the low-inventory colour across event views.
export function availabilityTone(seats) {
  if (seats === 0) return 'text-muted';
  return seats <= 5 ? 'text-warning' : 'text-success';
}

export function eventPrice(price) {
  return price === 0 ? 'Free' : formatRupees(price);
}
