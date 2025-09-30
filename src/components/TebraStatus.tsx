import React from 'react';

interface TebraStatusProps {
  isInitialized: boolean;
  onTestConnection?: () => void;
}

const TebraStatus: React.FC<TebraStatusProps> = ({ isInitialized, onTestConnection }) => {
  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className={`px-3 py-2 rounded-lg shadow-lg text-sm font-medium ${
        isInitialized 
          ? 'bg-green-100 text-green-800 border border-green-200' 
          : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
      }`}>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            isInitialized ? 'bg-green-500' : 'bg-yellow-500'
          }`}></div>
          <span>
            Tebra: {isInitialized ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        {onTestConnection && (
          <button
            onClick={onTestConnection}
            className="mt-1 text-xs underline hover:no-underline"
          >
            Test Connection
          </button>
        )}
      </div>
    </div>
  );
};

export default TebraStatus;
