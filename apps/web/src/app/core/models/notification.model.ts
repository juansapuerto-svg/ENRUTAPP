export interface Notification {
  id: string;
  userId: string;
  tripId: string;
  type: string;
  message: string;
  isRead: boolean;
  sentAt: string;
}
