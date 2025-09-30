export interface Appointment {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  category: 'womens-health' | 'mens-health' | 'mental-health';
  patientName: string;
  patientEmail?: string;
  patientPhone?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export type CalendarView = 'month' | 'week' | 'day';

export interface CalendarState {
  currentDate: Date;
  view: CalendarView;
  selectedDate: Date | null;
  appointments: Appointment[];
  showBookingModal: boolean;
  editingAppointment: Appointment | null;
}