import Swal from 'sweetalert2';

/**
 * Validates that a payment invoice URL is an explicit HTTPS URL.
 */
export function isSafeHttpsUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Prompts the user and redirects in the same tab to avoid mobile pop-up blockers.
 */
export function promptMayarRedirect(invoiceUrl: unknown): void {
  if (!isSafeHttpsUrl(invoiceUrl)) {
    Swal.fire('Error', 'Tautan pembayaran Mayar tidak valid.', 'error');
    return;
  }

  Swal.fire({
    title: 'Halaman Pembayaran Siap',
    html: '<p class="text-sm text-slate-600">Kamu akan diarahkan ke halaman pembayaran <strong>Mayar</strong> untuk menyelesaikan transaksi.</p>',
    icon: 'info',
    confirmButtonText: 'Buka Halaman Pembayaran',
    confirmButtonColor: '#1d4ed8',
    showCancelButton: true,
    cancelButtonText: 'Batal',
  }).then((result) => {
    if (result.isConfirmed) {
      window.location.assign(invoiceUrl);
    }
  });
}
