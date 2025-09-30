import React from 'react';
import { Appointment } from '../types/appointment';
import { getMonthDates, isSameDay } from '../utils/dateUtils';
import AppointmentCard from './AppointmentCard';

interface MonthViewProps {
  currentDate: Date;
  appointments: Appointment[];
  onDateSelect: (date: Date) => void;
  onAppointmentClick: (appointment: Appointment) => void;
}

const MonthView: React.FC<MonthViewProps> = ({
  currentDate,
  appointments,
  onDateSelect,
  onAppointmentClick,
}) => {
  const dates = getMonthDates(currentDate);
  const today = new Date();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter((apt) => isSameDay(apt.startTime, date));
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentDate.getMonth();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Week days header */}
      <div className="grid grid-cols-7 border-b border-gray-200">
        {weekDays.map((day) => (
          <div
            key={day}
            className="p-4 text-center text-sm font-semibold text-gray-700 bg-gray-50"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7">
        {dates.map((date, index) => {
          const dayAppointments = getAppointmentsForDate(date);
          const isToday = isSameDay(date, today);
          const isCurrentMonthDate = isCurrentMonth(date);

          return (
            <div
              key={index}
              onClick={() => onDateSelect(date)}
              className={`min-h-[120px] p-2 border-r border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors ${
                !isCurrentMonthDate ? 'bg-gray-50 text-gray-400' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`text-sm font-medium ${
                    isToday
                      ? 'bg-pink-500 text-white w-6 h-6 rounded-full flex items-center justify-center'
                      : ''
                  }`}
                >
                  {date.getDate()}
                </span>
                {dayAppointments.length > 0 && (
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                    {dayAppointments.length}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {dayAppointments.slice(0, 2).map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAppointmentClick(appointment);
                    }}
                  />
                ))}
                {dayAppointments.length > 2 && (
                  <div className="text-xs text-gray-500 text-center p-1">
                    +{dayAppointments.length - 2} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MonthView;