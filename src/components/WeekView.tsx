import React from 'react';
import { Appointment } from '../types/appointment';
import { getWeekDates, isSameDay, generateTimeSlots } from '../utils/dateUtils';
import AppointmentCard from './AppointmentCard';

interface WeekViewProps {
  currentDate: Date;
  appointments: Appointment[];
  onDateSelect: (date: Date) => void;
  onAppointmentClick: (appointment: Appointment) => void;
}

const WeekView: React.FC<WeekViewProps> = ({
  currentDate,
  appointments,
  onDateSelect,
  onAppointmentClick,
}) => {
  const weekDates = getWeekDates(currentDate);
  const timeSlots = generateTimeSlots();
  const today = new Date();

  const getAppointmentsForDateTime = (date: Date, timeSlot: string) => {
    const [hours, minutes] = timeSlot.split(':').map(Number);
    return appointments.filter((apt) => {
      if (!isSameDay(apt.startTime, date)) return false;
      const aptHour = apt.startTime.getHours();
      const aptMinute = apt.startTime.getMinutes();
      return aptHour === hours && aptMinute === minutes;
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Week header */}
      <div className="grid grid-cols-8 border-b border-gray-200">
        <div className="p-4 bg-gray-50"></div>
        {weekDates.map((date, index) => {
          const isToday = isSameDay(date, today);
          return (
            <div
              key={index}
              onClick={() => onDateSelect(date)}
              className={`p-4 text-center cursor-pointer hover:bg-gray-50 transition-colors ${
                isToday ? 'bg-pink-50' : 'bg-gray-50'
              }`}
            >
              <div className="text-xs font-medium text-gray-600 mb-1">
                {date.toLocaleDateString('en-US', { weekday: 'short' })}
              </div>
              <div
                className={`text-lg font-semibold ${
                  isToday
                    ? 'bg-pink-500 text-white w-8 h-8 rounded-full flex items-center justify-center mx-auto'
                    : 'text-gray-900'
                }`}
              >
                {date.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Time grid */}
      <div className="max-h-[600px] overflow-y-auto">
        {timeSlots.map((timeSlot, timeIndex) => (
          <div
            key={timeIndex}
            className="grid grid-cols-8 border-b border-gray-100 min-h-[60px]"
          >
            <div className="p-3 bg-gray-50 text-sm font-medium text-gray-600 border-r border-gray-200">
              {timeSlot}
            </div>
            {weekDates.map((date, dateIndex) => {
              const slotAppointments = getAppointmentsForDateTime(date, timeSlot);
              return (
                <div
                  key={dateIndex}
                  className="p-2 border-r border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => onDateSelect(date)}
                >
                  {slotAppointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAppointmentClick(appointment);
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default WeekView;