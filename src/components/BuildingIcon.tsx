import React from 'react';
import { BuildingCode } from '../game/types';

interface Props {
  code: BuildingCode;
  className?: string;
}

export const BuildingIcon: React.FC<Props> = ({ code, className = 'w-9 h-9' }) => {
  switch (code) {
    case 'R':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="5" width="14" height="13" rx="3" fill="#eb7c52" stroke="#132232" strokeWidth="1.5" />
          <rect x="22" y="5" width="14" height="13" rx="3" fill="#4f8fd4" stroke="#132232" strokeWidth="1.5" />
          <rect x="4" y="22" width="14" height="13" rx="3" fill="#ebb346" stroke="#132232" strokeWidth="1.5" />
          <rect x="22" y="22" width="14" height="13" rx="3" fill="#8d78c9" stroke="#132232" strokeWidth="1.5" />
          <rect x="9" y="13" width="4" height="5" rx="1" fill="#fff5de" />
          <rect x="27" y="13" width="4" height="5" rx="1" fill="#fff5de" />
          <rect x="9" y="30" width="4" height="5" rx="1" fill="#fff5de" />
          <rect x="27" y="30" width="4" height="5" rx="1" fill="#fff5de" />
        </svg>
      );
    case 'N':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="4" width="14" height="32" rx="3" fill="#5072a6" stroke="#132232" strokeWidth="1.5" />
          <rect x="22" y="11" width="12" height="25" rx="3" fill="#cc7366" stroke="#132232" strokeWidth="1.5" />
          <rect x="9" y="9" width="3" height="3" rx="0.6" fill="#ffe074" />
          <rect x="14" y="9" width="3" height="3" rx="0.6" fill="#cde8ff" />
          <rect x="9" y="16" width="3" height="3" rx="0.6" fill="#cde8ff" />
          <rect x="14" y="16" width="3" height="3" rx="0.6" fill="#ffe074" />
          <rect x="25" y="16" width="3" height="3" rx="0.6" fill="#ffe074" />
          <rect x="25" y="23" width="3" height="3" rx="0.6" fill="#cde8ff" />
        </svg>
      );
    case 'F':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="5" fill="#d9be52" stroke="#132232" strokeWidth="1.5" />
          <rect x="4" y="19" width="32" height="3" fill="#4aa8c9" />
          <circle cx="11" cy="11" r="2.2" fill="#74a32d" />
          <circle cx="20" cy="11" r="2.2" fill="#74a32d" />
          <circle cx="29" cy="11" r="2.2" fill="#74a32d" />
          <circle cx="11" cy="29" r="2.2" fill="#74a32d" />
          <circle cx="20" cy="29" r="2.2" fill="#74a32d" />
          <circle cx="29" cy="29" r="2.2" fill="#74a32d" />
        </svg>
      );
    case 'L':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="5" fill="#cbb985" stroke="#132232" strokeWidth="1.5" />
          <rect x="7" y="7" width="16" height="12" rx="2" fill="#c85038" stroke="#132232" strokeWidth="1.2" />
          <rect x="7" y="22" width="26" height="11" rx="3" fill="#9ec46d" stroke="#735a3c" strokeWidth="1.2" />
          <circle cx="14" cy="27.5" r="2.6" fill="#fff" />
          <rect x="21" y="25" width="7" height="5" rx="2" fill="#734a31" />
        </svg>
      );
    case 'V':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="5" fill="#c8a77b" stroke="#132232" strokeWidth="1.5" />
          <rect x="7" y="7" width="11" height="11" rx="2" fill="#46a8cc" stroke="#2c6880" strokeWidth="1" />
          <rect x="22" y="7" width="11" height="11" rx="2" fill="#46a8cc" stroke="#2c6880" strokeWidth="1" />
          <rect x="7" y="22" width="11" height="11" rx="2" fill="#46a8cc" stroke="#2c6880" strokeWidth="1" />
          <rect x="22" y="22" width="11" height="11" rx="2" fill="#46a8cc" stroke="#2c6880" strokeWidth="1" />
          <circle cx="12.5" cy="12.5" r="2" fill="#ff8e53" />
          <circle cx="27.5" cy="27.5" r="2" fill="#ff8e53" />
        </svg>
      );
    case 'W':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="6" width="32" height="28" rx="4" fill="#fffdf7" stroke="#132232" strokeWidth="1.5" />
          <rect x="4" y="6" width="8" height="12" fill="#e05a65" />
          <rect x="12" y="6" width="8" height="12" fill="#fff5e5" />
          <rect x="20" y="6" width="8" height="12" fill="#269487" />
          <rect x="28" y="6" width="8" height="12" fill="#fff5e5" />
          <rect x="15" y="24" width="10" height="10" rx="1.5" fill="#203147" />
        </svg>
      );
    case 'K':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="4" width="17" height="32" rx="3" fill="#3875c2" stroke="#132232" strokeWidth="1.5" />
          <rect x="25" y="14" width="10" height="22" rx="2" fill="#7eaee6" stroke="#132232" strokeWidth="1.5" />
          <rect x="10" y="9" width="3.5" height="4" rx="0.5" fill="#cde8ff" />
          <rect x="16" y="9" width="3.5" height="4" rx="0.5" fill="#cde8ff" />
          <rect x="10" y="17" width="3.5" height="4" rx="0.5" fill="#cde8ff" />
          <rect x="16" y="17" width="3.5" height="4" rx="0.5" fill="#cde8ff" />
        </svg>
      );
    case 'P':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="26" y="6" width="7" height="16" rx="1.5" fill="#c85038" stroke="#132232" strokeWidth="1.5" />
          <circle cx="31" cy="4" r="2.2" fill="#e2e8f0" />
          <rect x="5" y="18" width="30" height="17" rx="3" fill="#8d99a8" stroke="#132232" strokeWidth="1.5" />
          <rect x="9" y="23" width="4" height="4" rx="0.5" fill="#ffe074" />
          <rect x="17" y="23" width="4" height="4" rx="0.5" fill="#cde8ff" />
          <rect x="25" y="23" width="4" height="4" rx="0.5" fill="#cde8ff" />
        </svg>
      );
    case 'B':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="13" width="28" height="22" rx="3" fill="#2bb3a3" stroke="#132232" strokeWidth="1.5" />
          <circle cx="20" cy="11" r="7" fill="#fff5dc" stroke="#132232" strokeWidth="1.5" />
          <text x="20" y="14" fontSize="9" fontWeight="bold" textAnchor="middle" fill="#132232">$</text>
          <rect x="16" y="26" width="8" height="9" rx="1.5" fill="#203147" />
        </svg>
      );
    case 'M':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="8" fill="#8fcc78" stroke="#132232" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="7" fill="#4bb3d4" stroke="#e3d8be" strokeWidth="1.5" />
          <circle cx="13" cy="13" r="5" fill="#3f8a52" />
          <circle cx="11.5" cy="11.5" r="2" fill="#7fd18b" />
          <circle cx="29" cy="12" r="4" fill="#3f8a52" />
        </svg>
      );
    case 'S':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="20" y1="3" x2="20" y2="12" stroke="#132232" strokeWidth="2" />
          <rect x="20" y="4" width="8" height="5" fill="#e5484d" />
          <rect x="6" y="12" width="28" height="23" rx="3" fill="#f2c94c" stroke="#132232" strokeWidth="1.5" />
          <rect x="16" y="25" width="8" height="10" rx="1.5" fill="#203147" />
          <rect x="10" y="17" width="4" height="4" rx="0.5" fill="#cde8ff" />
          <rect x="26" y="17" width="4" height="4" rx="0.5" fill="#cde8ff" />
        </svg>
      );
    case 'U':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="13" width="28" height="22" rx="3" fill="#9b7ede" stroke="#132232" strokeWidth="1.5" />
          <circle cx="20" cy="11" r="7" fill="#fff5dc" stroke="#132232" strokeWidth="1.5" />
          <circle cx="20" cy="11" r="3.2" fill="#9b7ede" />
          <rect x="16" y="26" width="8" height="9" rx="1.5" fill="#203147" />
        </svg>
      );
    case 'H':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="11" width="28" height="24" rx="3" fill="#f4f7fa" stroke="#132232" strokeWidth="1.5" />
          <rect x="17" y="4" width="6" height="14" rx="1" fill="#e5484d" />
          <rect x="13" y="8" width="14" height="6" rx="1" fill="#e5484d" />
          <rect x="16" y="26" width="8" height="9" rx="1.5" fill="#203147" />
        </svg>
      );
    case 'T':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="4" width="32" height="32" rx="6" fill="#465463" stroke="#132232" strokeWidth="1.5" />
          <rect x="6" y="7" width="28" height="10" rx="3" fill="#1f3a56" stroke="#132232" strokeWidth="1" />
          <rect x="6" y="14" width="28" height="3" rx="1" fill="#f5a623" />
          <rect x="13" y="9" width="14" height="4.5" rx="1.5" fill="#f8fafc" />
          <rect x="10" y="21" width="8" height="12" rx="2" fill="#f5a623" stroke="#132232" strokeWidth="1.1" />
          <rect x="11.5" y="22.5" width="5" height="3" rx="0.6" fill="#b8e0f5" />
          <rect x="22" y="21" width="8" height="12" rx="2" fill="#ffbe3b" stroke="#132232" strokeWidth="1.1" />
          <rect x="23.5" y="22.5" width="5" height="3" rx="0.6" fill="#b8e0f5" />
        </svg>
      );
    case 'G':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <line x1="20" y1="3" x2="20" y2="12" stroke="#132232" strokeWidth="2" />
          <rect x="20" y="4" width="8" height="5" fill="#e5484d" />
          <rect x="6" y="12" width="28" height="23" rx="3" fill="#b5838d" stroke="#132232" strokeWidth="1.5" />
          <rect x="16" y="25" width="8" height="10" rx="1.5" fill="#203147" />
          <rect x="10" y="17" width="4" height="4" rx="0.5" fill="#cde8ff" />
          <rect x="26" y="17" width="4" height="4" rx="0.5" fill="#cde8ff" />
        </svg>
      );
    default: {
      // Citizen-owned business icon
      const fillMap: Record<string, string> = {
        A: '#f4845f',
        C: '#a47148',
        D: '#6c757d',
        E: '#06b6d4',
        I: '#c77dff',
      };
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="9" width="28" height="25" rx="4" fill={fillMap[code] || '#e59a5b'} stroke="#132232" strokeWidth="1.5" />
          <rect x="6" y="23" width="28" height="7" fill="#fffdf7" stroke="#132232" strokeWidth="1" />
          <circle cx="14" cy="16" r="2" fill="#cde8ff" />
          <circle cx="26" cy="16" r="2" fill="#cde8ff" />
        </svg>
      );
    }
  }
};
