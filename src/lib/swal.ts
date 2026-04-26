import Swal from 'sweetalert2';

export const showLoading = (title = 'Mohon Tunggu...', text = 'Sedang memproses data') => {
  Swal.fire({
    title,
    text,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => {
      Swal.showLoading();
    },
  });
};

export const stopLoading = () => {
  Swal.close();
};

export const showSuccess = (title: string, text?: string) => {
  return Swal.fire({
    title,
    text,
    icon: 'success',
    confirmButtonColor: '#1d4ed8', // blue-700
  });
};

export const showError = (title: string, text?: string) => {
  return Swal.fire({
    title,
    text,
    icon: 'error',
    confirmButtonColor: '#1d4ed8',
  });
};

export const showConfirm = (options: {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  icon?: 'warning' | 'info' | 'question';
}) => {
  return Swal.fire({
    title: options.title,
    text: options.text,
    icon: options.icon || 'warning',
    showCancelButton: true,
    confirmButtonColor: '#1d4ed8',
    cancelButtonColor: '#64748b', // slate-500
    confirmButtonText: options.confirmText || 'Ya, Lanjutkan',
    cancelButtonText: options.cancelText || 'Batal',
  });
};

export const showToast = (options: { title: string; icon?: 'success' | 'error' | 'warning' | 'info' }) => {
  const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });

  Toast.fire({
    icon: options.icon || 'success',
    title: options.title,
  });
};
