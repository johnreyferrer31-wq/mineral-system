import React from 'react';

export default function WaterIllustration({ type = 'gallon-round', className = 'w-28 h-28' }) {
  if (type && (type.startsWith('http://') || type.startsWith('https://') || type.startsWith('/'))) {
    return <img src={type} alt="AquaPure Water Product" className={`${className} object-contain`} />;
  }

  const isAlkaline = type === 'gallon-alkaline';
  const isSlim = type === 'gallon-slim' || type === 'new-slim';
  const isCase = type === 'bottled-case';
  const isNew = type === 'new-round' || type === 'new-slim';

  if (isCase) {
    return (
      <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="16" y="42" width="88" height="58" rx="10" fill="#EAF6FF" stroke="#0875B9" strokeWidth="3" />
        <rect x="28" y="24" width="16" height="44" rx="5" fill="#7CC4F8" stroke="#0875B9" strokeWidth="2.5" />
        <rect x="52" y="24" width="16" height="44" rx="5" fill="#7CC4F8" stroke="#0875B9" strokeWidth="2.5" />
        <rect x="76" y="24" width="16" height="44" rx="5" fill="#7CC4F8" stroke="#0875B9" strokeWidth="2.5" />
        <rect x="31" y="18" width="10" height="6" rx="2" fill="#064B7A" />
        <rect x="55" y="18" width="10" height="6" rx="2" fill="#064B7A" />
        <rect x="79" y="18" width="10" height="6" rx="2" fill="#064B7A" />
        <rect x="24" y="64" width="72" height="24" rx="6" fill="#0875B9" />
        <text x="60" y="80" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">24 x 500ml</text>
      </svg>
    );
  }

  if (isSlim) {
    return (
      <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="46" y="12" width="28" height="10" rx="4" fill="#064B7A" />
        <rect x="28" y="22" width="64" height="84" rx="14" fill={isNew ? '#D4EEFF' : '#EAF6FF'} stroke="#0875B9" strokeWidth="3" />
        <path d="M30 60 C45 54, 75 66, 90 58 L90 92 C90 99, 84 104, 77 104 L43 104 C36 104, 30 99, 30 92 Z" fill="#0875B9" fillOpacity="0.22" />
        <rect x="38" y="38" width="44" height="18" rx="6" fill="#0875B9" />
        <text x="60" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">SLIM 5G</text>
        <rect x="86" y="74" width="14" height="10" rx="3" fill="#064B7A" />
        <circle cx="98" cy="88" r="3" fill="#0875B9" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="48" y="10" width="24" height="10" rx="3" fill={isAlkaline ? '#0D9488' : '#064B7A'} />
      <path
        d="M46 20 L74 20 L86 38 C90 44, 92 50, 92 58 L92 94 C92 102, 85 108, 77 108 L43 108 C35 108, 28 102, 28 94 L28 58 C28 50, 30 44, 34 38 Z"
        fill={isAlkaline ? '#CCFBF1' : isNew ? '#D4EEFF' : '#EAF6FF'}
        stroke={isAlkaline ? '#0D9488' : '#0875B9'}
        strokeWidth="3"
      />
      <path
        d="M30 66 C46 58, 74 72, 90 64 L90 94 C90 100, 84 106, 77 106 L43 106 C36 106, 30 100, 30 94 Z"
        fill={isAlkaline ? '#0D9488' : '#0875B9'}
        fillOpacity="0.25"
      />
      <rect x="38" y="45" width="44" height="20" rx="6" fill={isAlkaline ? '#0D9488' : '#0875B9'} />
      <text x="60" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">
        {isAlkaline ? 'ALKALINE' : 'AQUAPURE'}
      </text>
      {isNew && (
        <circle cx="88" cy="24" r="10" fill="#0875B9" />
      )}
      {isNew && (
        <text x="88" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="700">NEW</text>
      )}
    </svg>
  );
}
