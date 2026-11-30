import React from "react";

export function ChainIcon({ id, size = 28 }: { id: string; size?: number }) {
  const key = id.toLowerCase();
  switch (key) {
    case "bsc":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#F3BA2F" />
          <path d="M16 7.5L18.9 10.4L13.1 16.2L10.2 13.3L16 7.5ZM21.6 13.1L24.5 16L16 24.5L7.5 16L10.4 13.1L16 18.7L21.6 13.1ZM16 12.6L18.9 15.5L16 18.4L13.1 15.5L16 12.6Z" fill="#FFFFFF" />
        </svg>
      );
    case "opbnb":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#1E2329" />
          <circle cx="16" cy="16" r="11" stroke="#F3BA2F" strokeWidth="2.2" />
          <path d="M16 10L20.5 16L16 22L11.5 16L16 10Z" fill="#F3BA2F" />
        </svg>
      );
    case "base":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#0052FF" />
          <path d="M16 6.5C10.75 6.5 6.5 10.75 6.5 16C6.5 21.25 10.75 25.5 16 25.5C20.9 25.5 24.95 21.78 25.45 17H15.5V15H25.45C24.95 10.22 20.9 6.5 16 6.5Z" fill="#FFFFFF" />
        </svg>
      );
    case "polygon":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#8247E5" />
          <path d="M21.2 12.4C20.7 12.1 20.1 12.1 19.6 12.4L16.8 14L14.9 15.1L12.1 16.7C11.6 17 11 17 10.5 16.7L8.3 15.4C7.8 15.1 7.5 14.6 7.5 14V11.5C7.5 10.9 7.8 10.4 8.3 10.1L10.5 8.8C11 8.5 11.6 8.5 12.1 8.8L14.3 10.1C14.8 10.4 15.1 10.9 15.1 11.5V13.1L17 12V10.4C17 9.8 16.7 9.3 16.2 9L12.1 6.6C11.6 6.3 11 6.3 10.5 6.6L6.4 9C5.9 9.3 5.6 9.8 5.6 10.4V15.1C5.6 15.7 5.9 16.2 6.4 16.5L10.5 18.9C11 19.2 11.6 19.2 12.1 18.9L14.9 17.3L16.8 16.2L19.6 14.6C20.1 14.3 20.7 14.3 21.2 14.6L23.4 15.9C23.9 16.2 24.2 16.7 24.2 17.3V19.8C24.2 20.4 23.9 20.9 23.4 21.2L21.2 22.5C20.7 22.8 20.1 22.8 19.6 22.5L17.4 21.2C16.9 20.9 16.6 20.4 16.6 19.8V18.2L14.7 19.3V20.9C14.7 21.5 15 22 15.5 22.3L19.6 24.7C20.1 25 20.7 25 21.2 24.7L25.3 22.3C25.8 22 26.1 21.5 26.1 20.9V16.2C26.1 15.6 25.8 15.1 25.3 14.8L21.2 12.4Z" fill="#FFFFFF" />
        </svg>
      );
    case "ton":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#0098EA" />
          <path d="M22.2 10.2H9.8C8.6 10.2 7.9 11.5 8.5 12.5L15.1 23.6C15.5 24.3 16.5 24.3 16.9 23.6L23.5 12.5C24.1 11.5 23.4 10.2 22.2 10.2ZM15.2 20.4L10.6 12.4C10.4 12.1 10.6 11.8 11 11.8H15.2V20.4ZM21.4 12.4L16.8 20.4V11.8H21C21.4 11.8 21.6 12.1 21.4 12.4Z" fill="#FFFFFF" />
        </svg>
      );
    case "tron":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#EF0027" />
          <path d="M8.5 8.8L23.6 11.6L16.3 24.4L8.5 8.8ZM10.9 10.7L16.1 21.1L17.9 14.3L10.9 10.7ZM19.1 13.7L21.5 12.4L12.7 10.8L19.1 13.7Z" fill="#FFFFFF" />
        </svg>
      );
    case "ethereum":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#627EEA" />
          <path d="M16 6.5L10.2 16.2L16 19.6L21.8 16.2L16 6.5ZM16 20.9L10.2 17.5L16 25.5L21.8 17.5L16 20.9Z" fill="#FFFFFF" />
        </svg>
      );
    case "litecoin":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="#345D9D" />
          <path d="M14.3 20.6L15.4 16.6L17.8 15.7L18.4 13.5L16 14.4L17.5 8.8H13.7L11.7 16.2L9.8 16.9L9.2 19.1L11.1 18.4L10 22.6H21.2L22 19.6H14.3V20.6Z" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#2563EB" />
          <text x="12" y="16" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
            {key.slice(0, 2).toUpperCase()}
          </text>
        </svg>
      );
  }
}
