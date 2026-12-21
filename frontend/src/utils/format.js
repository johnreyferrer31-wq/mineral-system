export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const d = new Date(dateString.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return dateString;
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const d = new Date(dateString.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
