"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { announcementService } from "@/lib/firebase/announcementService";
import { onAuthStateChanged } from "firebase/auth";
import { getAuthClient } from "@/lib/firebase/firebaseClient";
import { X } from "lucide-react";
import { showSuccess, showError } from "@/lib/swal";
import { isSafeHttpsUrl } from "@/lib/payment/mayarRedirect";
import { sanitizeAnnouncementHtml } from "@/lib/utils/sanitizeAnnouncementHtml";

export default function AnnouncementManager() {
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [activePopups, setActivePopups] = useState<any[]>([]);

  useEffect(() => {
    const auth = getAuthClient();
    if (!auth) {
      setUser(null);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser ? { uid: firebaseUser.uid, email: firebaseUser.email || '' } : null);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Only fetch if we are in dashboard or app routes, not in public/landing
    if (!pathname.startsWith("/dashboard") && !pathname.startsWith("/tryout-saya") && !pathname.startsWith("/katalog-tryout")) {
      return;
    }
    fetchAnnouncements();
  }, [pathname]);

  const fetchAnnouncements = async () => {
    try {
      const data = await announcementService.getActiveAnnouncements(pathname);
      
      // Filter out dismissed announcements
      const closedDataStr = localStorage.getItem('closed_announcements');
      const closedData = closedDataStr ? JSON.parse(closedDataStr) : {};
      const now = Date.now();

      const toShow = data.filter(a => {
        const closedUntil = closedData[a.id];
        // If closedUntil exists and now is less than closedUntil, hide it
        if (closedUntil && now < closedUntil) {
          return false;
        }
        return true;
      });

      setActivePopups(toShow);
    } catch (error) {
      console.error("Failed to load announcements");
    }
  };

  const handleClose = (announcement: any, force = false) => {
    if (!force && !announcement.isDismissible && announcement.contentType === 'feedback') {
      // Cannot be dismissed manually if it's a mandatory feedback form
      return;
    }

    const { id, reappearDuration = 24 } = announcement;
    
    // Default 24 hours if duration is not set or 0
    // If reappearDuration is explicitly 0, we can interpret it as "never show again"
    const hideDurationMs = reappearDuration === 0 
      ? 365 * 24 * 60 * 60 * 1000 // 1 year
      : reappearDuration * 60 * 60 * 1000;
      
    const closedDataStr = localStorage.getItem('closed_announcements');
    const closedData = closedDataStr ? JSON.parse(closedDataStr) : {};
    
    closedData[id] = Date.now() + hideDurationMs;
    localStorage.setItem('closed_announcements', JSON.stringify(closedData));

    setActivePopups(prev => prev.filter(p => p.id !== id));
  };

  if (activePopups.length === 0) return null;

  return (
    <>
      {activePopups.map((popup) => (
        <PopupRenderer 
          key={popup.id} 
          popup={popup} 
          onClose={() => handleClose(popup)} 
          user={user}
        />
      ))}
    </>
  );
}

function PopupRenderer({ popup, onClose, user }: { popup: any, onClose: (force?: boolean) => void, user: any }) {
  const [formData, setFormData] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormChange = (fieldId: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [fieldId]: value }));
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const requiredFields = popup.formSchema?.filter((f: any) => f.required) || [];
    for (const field of requiredFields) {
      if (!formData[field.id]) {
        showError(`Pertanyaan "${field.label}" wajib diisi`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await announcementService.submitFeedback(
        popup.id,
        user?.uid || 'anonymous',
        user?.email || 'anonymous',
        formData
      );
      await showSuccess("Terima kasih atas tanggapan Anda!");
      // Mark as closed and don't show again
      const closedDataStr = localStorage.getItem('closed_announcements');
      const closedData = closedDataStr ? JSON.parse(closedDataStr) : {};
      closedData[popup.id] = Date.now() + (365 * 24 * 60 * 60 * 1000); // 1 year
      localStorage.setItem('closed_announcements', JSON.stringify(closedData));
      
      onClose(true); // Force hide it directly
    } catch (error) {
      showError("Terjadi kesalahan saat mengirim tanggapan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderContent = () => (
    <div className="space-y-4">
      {popup.title && <h2 className="text-xl font-bold text-slate-800">{popup.title}</h2>}
      
      <div 
        className="prose prose-sm max-w-none text-slate-600"
        dangerouslySetInnerHTML={{ __html: sanitizeAnnouncementHtml(popup.content) }}
      />

      {/* Action Button for Info/Event */}
      {(popup.contentType === 'info' || popup.contentType === 'event') && isSafeHttpsUrl(popup.actionLink) && (
        <div className="pt-4 mt-4 border-t border-slate-100">
          <a 
            href={popup.actionLink} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-block w-full text-center bg-primary text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-600 transition-colors shadow-md shadow-blue-500/20"
          >
            {popup.actionText || 'Klik Disini'}
          </a>
        </div>
      )}

      {/* Feedback Form */}
      {popup.contentType === 'feedback' && popup.formSchema && popup.formSchema.length > 0 && (
        <form onSubmit={handleSubmitFeedback} className="pt-4 mt-4 border-t border-slate-100 space-y-4">
          {popup.formSchema.map((field: any) => (
            <div key={field.id} className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                {field.label} {field.required && <span className="text-red-500">*</span>}
              </label>
              
              {field.type === 'text' && (
                <input
                  type="text"
                  required={field.required}
                  value={formData[field.id] || ''}
                  onChange={(e) => handleFormChange(field.id, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                />
              )}
              
              {field.type === 'textarea' && (
                <textarea
                  required={field.required}
                  value={formData[field.id] || ''}
                  onChange={(e) => handleFormChange(field.id, e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                />
              )}
              
              {field.type === 'select' && (
                <select
                  required={field.required}
                  value={formData[field.id] || ''}
                  onChange={(e) => handleFormChange(field.id, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none bg-white"
                >
                  <option value="">-- Pilih --</option>
                  {field.options?.map((opt: string) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              )}

              {field.type === 'radio' && (
                <div className="space-y-2 mt-2">
                  {field.options?.map((opt: string) => (
                    <label key={opt} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name={field.id}
                        value={opt}
                        checked={formData[field.id] === opt}
                        onChange={(e) => handleFormChange(field.id, e.target.value)}
                        required={field.required}
                        className="text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-slate-600">{opt}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-4 bg-primary text-white px-6 py-2.5 rounded-xl font-bold hover:bg-blue-600 transition-colors shadow-md shadow-blue-500/20 disabled:opacity-50"
          >
            {isSubmitting ? "Mengirim..." : "Kirim Tanggapan"}
          </button>
        </form>
      )}
    </div>
  );

  // Styling wrapper based on popupStyle
  const Wrapper = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
    <div className={`bg-white shadow-2xl overflow-hidden relative ${className}`}>
      {popup.isDismissible && (
        <button 
          onClick={() => onClose()}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 p-1 rounded-full transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>
      )}
      {children}
    </div>
  );

  switch (popup.popupStyle) {
    case 'full-screen':
      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <Wrapper className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-8">
            {renderContent()}
          </Wrapper>
        </div>
      );
      
    case 'alert':
      return (
        <div className="fixed top-0 left-0 right-0 z-[100] animate-in slide-in-from-top duration-300">
          <Wrapper className="w-full p-4 border-b-4 border-primary">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex-1">
                {renderContent()}
              </div>
            </div>
          </Wrapper>
        </div>
      );

    case 'bottom-right':
      return (
        <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-8 duration-300">
          <Wrapper className="w-full max-w-sm rounded-2xl p-6 border border-slate-100">
            {renderContent()}
          </Wrapper>
        </div>
      );

    case 'top-right':
      return (
        <div className="fixed top-6 right-6 z-[100] animate-in slide-in-from-top-8 duration-300">
          <Wrapper className="w-full max-w-sm rounded-2xl p-6 border border-slate-100">
            {renderContent()}
          </Wrapper>
        </div>
      );

    case 'center':
    default:
      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <Wrapper className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl p-6 animate-in zoom-in-95 duration-300">
            {renderContent()}
          </Wrapper>
        </div>
      );
  }
}
