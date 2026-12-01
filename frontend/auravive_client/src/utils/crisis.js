// Single source of truth for crisis support details shown in the app.
// Keep in sync with backend/core/safety.py.
// IMPORTANT: confirm every number with the client before launch.

export const EMERGENCY = {
  label: 'Emergency (police, ambulance)',
  display: '999 or 112',
  tel: '999',
};

export const CRISIS_HELPLINES = [
  {
    id: 'kenya-red-cross',
    name: 'Kenya Red Cross',
    description: 'Toll-free support line',
    phone: '1199',
  },
  {
    id: 'befrienders-kenya',
    name: 'Befrienders Kenya',
    description: 'Free, confidential emotional support. Check opening hours.',
    phone: '+254 722 178 177',
  },
  {
    id: 'gbv-1195',
    name: 'National GBV Helpline',
    description: 'Free and confidential, open 24 hours',
    phone: '1195',
  },
  {
    id: 'childline-116',
    name: 'Childline Kenya',
    description: 'National child helpline, free and open 24 hours',
    phone: '116',
  },
  {
    id: 'counselling-1190',
    name: 'Counselling helpline',
    description: 'Free counselling line',
    phone: '1190',
  },
];

// The two lines shown in compact places such as the footer.
export const PRIMARY_HELPLINES = CRISIS_HELPLINES.slice(0, 2);

// Turns "+254 722 178 177" into "+254722178177" for tel: links.
export const toTel = (phone) => String(phone || '').replace(/[^\d+]/g, '');