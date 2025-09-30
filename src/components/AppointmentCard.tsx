import React from 'react';
import { Clock, User, Phone, Mail } from 'lucide-react';
import { Appointment } from '../types/appointment';
import { formatTime } from '../utils/dateUtils';

interface AppointmentCardProps {
  appointment: Appointment;
  onClick: (appointment: Appointment) => void;
}

const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  onClick,
}) => {
  const getCategoryColor = (category: Appointment['category']) => {
    switch (category) {
      case 'womens-health':
        return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'mens-health':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'mental-health':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryLabel = (category: Appointment['category']) => {
    switch (category) {
      case 'womens-health':
        return "Women's Health";
      case 'mens-health':
        return "Men's Health";
      case 'mental-health':
        return 'Mental Health';
      default:
        return category;
    }
  };

  const getStatusColor = (status: Appointment['status']) => {
    switch (status) {
      case 'scheduled':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div
      onClick={() => onClick(appointment)}
      className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-1 ${getCategoryColor(
        appointment.category
      )}`}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-sm">{appointment.title}</h3>
        <span
          className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
            appointment.status
          )}`}
        >
          {appointment.status}
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center space-x-2 text-xs">
          <Clock className="w-3 h-3" />
          <span>
            {formatTime(appointment.startTime)} -{' '}
            {formatTime(appointment.endTime)}
          </span>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <User className="w-3 h-3" />
          <span>{appointment.patientName}</span>
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className="text-xs font-medium">
            {getCategoryLabel(appointment.category)}
          </span>
          
          {appointment.patientPhone && (
            <div className="flex items-center space-x-1">
              <Phone className="w-3 h-3" />
              <Mail className="w-3 h-3" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppointmentCard;