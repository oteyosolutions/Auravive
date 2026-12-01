import React from 'react';
import { Link } from 'react-router-dom';
import { EMERGENCY, PRIMARY_HELPLINES, toTel } from '../../utils/crisis';

const EmergencyFooter = () => {
  return (
    <div
      className="bg-gradient-to-r from-red-600 to-orange-600 text-white px-4 py-3"
      role="region"
      aria-label="Emergency support"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-sm">
        <div className="flex items-center space-x-2">
          <span className="text-lg" aria-hidden="true">🆘</span>
          <span className="font-medium">Need immediate help?</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-2 sm:mt-0">
          <a
            href={`tel:${EMERGENCY.tel}`}
            className="px-4 py-1.5 bg-white text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors text-xs"
          >
            Emergency: {EMERGENCY.display}
          </a>

          {PRIMARY_HELPLINES.map((line) => (
            <a
              key={line.id}
              href={`tel:${toTel(line.phone)}`}
              className="px-4 py-1.5 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors text-xs"
            >
              {line.name}: {line.phone}
            </a>
          ))}

          <Link
            to="/help"
            className="px-4 py-1.5 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors text-xs"
          >
            Find help now →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default EmergencyFooter;