import { useEffect, useState } from 'react';
import { brandingService } from '../services/api';

/**
 * eSIM and Flight Tickets are handled on WhatsApp: their buttons open a chat with
 * "Customer Support 2" (Admin → Settings → Site Settings, served as site.phone by
 * GET /api/public/branding). No number set → the buttons keep opening the in-app pages.
 */

/** Pages whose buttons open WhatsApp instead, with the message the chat starts with */
export const WHATSAPP_SERVICES: Record<string, string> = {
  '/dashboard/esim': 'Hello, I would like to buy an eSIM.',
  '/services/esim': 'Hello, I would like to buy an eSIM.',
  '/dashboard/flights': 'Hello, I would like to book a flight ticket.',
  '/services/flights': 'Hello, I would like to book a flight ticket.',
};

/** "0803 123 4567" → "2348031234567", "+44 7700 900123" → "447700900123"; '' if it isn't a phone number */
export function waNumber(raw: string): string {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (/^0\d{10}$/.test(d)) d = `234${d.slice(1)}`; // Nigerian local format
  d = d.replace(/\D/g, '');
  return /^\d{8,15}$/.test(d) ? d : '';
}

export const waLink = (number: string, text = '') => `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

let pending: Promise<string> | null = null;
/** The support WhatsApp number (digits only), loaded once per page load */
export const loadSupportWhatsApp = () =>
  (pending ??= brandingService
    .get()
    .then((res) => waNumber(String((res.data?.site || res.data?.data?.site || {}).phone || '')))
    .catch(() => {
      pending = null; // try again next time
      return '';
    }));

/** '' until loaded / when no number is set */
export function useSupportWhatsApp(): string {
  const [n, setN] = useState('');
  useEffect(() => {
    let alive = true;
    loadSupportWhatsApp().then((v) => alive && setN(v));
    return () => {
      alive = false;
    };
  }, []);
  return n;
}

/** WhatsApp link for a page path, or null when that page isn't a WhatsApp service / no number is set */
export function whatsappFor(number: string, path: string): string | null {
  const text = WHATSAPP_SERVICES[path];
  return number && text ? waLink(number, text) : null;
}
