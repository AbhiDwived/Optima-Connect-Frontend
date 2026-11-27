/**
 * Single source of truth for the WhatsApp & Phone Call numbers used across the storefront.
 * Both WhatsApp and Call use the same number: +91 9818230418.
 */
export const SUPPORT_WHATSAPP_NUMBER = "919818230418";
export const SUPPORT_PHONE_NUMBER = "919818230418";
export const SUPPORT_PHONE_FORMATTED = "+91 9818230418";

export const buildWhatsAppUrl = (message: string, number: string = SUPPORT_WHATSAPP_NUMBER): string =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
