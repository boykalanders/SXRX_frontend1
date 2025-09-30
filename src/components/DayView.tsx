import React from 'react';
import { Appointment } from '../types/appointment';
import { generateTimeSlots, isSameDay } from '../utils/dateUtils';
import AppointmentCard from './AppointmentCard';

interface DayViewProps {
  currentDate: Date;
  appointments: Appointment[];
  onAppointmentClick: (appointment: Appointment) => void;
  onTimeSlotClick: (time: string) => void;
}

const DayView: React.FC<DayViewProps> = ({
  currentDate,
  appointments,
  onAppointmentClick,
  onTimeSlotClick,
}) => {
  const timeSlots = generateTimeSlots();
  const today = new Date();
  const isToday = isSameDay(currentDate, today);

  const getAppointmentsForTime = (timeSlot: string) => {
    const [hours, minutes] = timeSlot.split(':').map(Number);
    return appointments.filter((apt) => {
      if (!isSameDay(apt.startTime, currentDate)) return false;
      const aptHour = apt.startTime.getHours();
      const aptMinute = apt.startTime.getMinutes();
      return aptHour === hours && aptMinute === minutes;
    });
  };

  const formatDateHeader = () => {
    return currentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Day header */}
      <div className={`p-6 text-center border-b border-gray-200 ${
        isToday ? 'bg-pink-50' : 'bg-gray-50'
      }`}>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {formatDateHeader()}
        </h2>
        {isToday && (
          <span className="inline-block px-3 py-1 bg-pink-500 text-white text-sm font-medium rounded-full">
            Today
          </span>
        )}
      </div>

      {/* Time slots */}
      <div className="max-h-[700px] overflow-y-auto">
        {timeSlots.map((timeSlot, index) => {
          const slotAppointments = getAppointmentsForTime(timeSlot);
          const hasAppointments = slotAppointments.length > 0;

          return (
            <div
              key={index}
              className={`border-b border-gray-100 min-h-[80px] transition-colors ${
                hasAppointments ? 'bg-blue-50' : 'hover:bg-gray-50'
              }`}
            >
              <div className="flex">
                <div className="w-20 p-4 bg-gray-50 border-r border-gray-200 flex items-start">
                  <span className="text-sm font-medium text-gray-600">
                    {timeSlot}
                  </span>
                </div>
                
                <div 
                  className="flex-1 p-4 cursor-pointer"
                  onClick={() => !hasAppointments && onTimeSlotClick(timeSlot)}
                >
                  {hasAppointments ? (
                    <div className="space-y-2">
                      {slotAppointments.map((appointment) => (
                        <div key={appointment.id} className="max-w-md">
                          <AppointmentCard
                            appointment={appointment}
                            onClick={() => onAppointmentClick(appointment)}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center h-12 text-gray-400 text-sm">
                      Click to book appointment
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DayView;