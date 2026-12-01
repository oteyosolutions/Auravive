import React from 'react';
import { PhoneIcon } from '@heroicons/react/24/outline';
import { EMERGENCY, CRISIS_HELPLINES, toTel } from '../../../utils/crisis';

// Tappable crisis numbers. When the server sends its own list with a crisis
// reply (resources), that list is used. Otherwise the built-in Kenyan list.
const CrisisHelp = ({ resources, all = false }) => {
  const emergencyDisplay = resources?.emergency || EMERGENCY.display;

  const serverLines =
    Array.isArray(resources?.helplines) && resources.helplines.length > 0
      ? resources.helplines
      : null;

  const helplines =
    serverLines || (all ? CRISIS_HELPLINES : CRISIS_HELPLINES.slice(0, 2));

  return (
    <div
      className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3"
      role="group"
      aria-label="Crisis support numbers"
    >
      <p className="text-xs font-semibold text-red-700 mb-2">
        Talk to someone now
      </p>

      <div className="flex flex-wrap gap-2">
        <a
          href={`tel:${EMERGENCY.tel}`}
          className="inline-flex items-center rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          <PhoneIcon className="w-4 h-4 mr-1" />
          Emergency: {emergencyDisplay}
        </a>

        {helplines.map((line) => (
          <a
            key={line.id || line.name}
            href={`tel:${line.tel || toTel(line.phone)}`}
            className="inline-flex items-center rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <PhoneIcon className="w-4 h-4 mr-1" />
            {line.name}: {line.phone}
          </a>
        ))}
      </div>
    </div>
  );
};

export default CrisisHelp;