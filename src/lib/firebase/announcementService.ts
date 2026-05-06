import { collection, query, where, getDocs, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { getFirestoreClient } from '@/lib/firebase/firebaseClient';

const COLLECTION_NAME = 'announcements';
const SUBMISSIONS_COLLECTION = 'announcement_submissions';

export const announcementService = {
  async getActiveAnnouncements(pathname: string) {
    try {
      const db = getFirestoreClient();
      if (!db) return [];

      const now = Timestamp.now();
      
      const q = query(
        collection(db, COLLECTION_NAME),
        where('isActive', '==', true),
        // Firebase has limitations on multiple inequality filters on different fields,
        // so we filter by status and filter the dates on the client side.
      );

      const snapshot = await getDocs(q);
      const announcements = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];

      // Filter by time and location
      return announcements.filter(a => {
        const isTimeValid = a.startTime.toMillis() <= now.toMillis() && a.endTime.toMillis() >= now.toMillis();
        const isLocationValid = a.locations?.includes('all') || a.locations?.some((loc: string) => pathname.startsWith(loc));
        return isTimeValid && isLocationValid;
      });
    } catch (error) {
      console.error("Error fetching announcements:", error);
      return [];
    }
  },

  async submitFeedback(announcementId: string, userId: string, userEmail: string, answers: any) {
    try {
      const db = getFirestoreClient();
      if (!db) throw new Error("Firebase not initialized");

      await addDoc(collection(db, SUBMISSIONS_COLLECTION), {
        announcementId,
        userId,
        userEmail,
        answers,
        submittedAt: serverTimestamp()
      });
      return true;
    } catch (error) {
      console.error("Error submitting feedback:", error);
      throw error;
    }
  }
};
