
export interface WhatsAppInquiryPayload {
  productId?: string;
  productName?: string;
  productCategory?: string;
  message?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
}

export interface StoredCustomerContact {
  name?: string;
  email?: string;
  phone?: string;
}

const STORAGE_KEY_PHONE = "optima_customer_phone";
const STORAGE_KEY_NAME = "optima_customer_name";
const STORAGE_KEY_EMAIL = "optima_customer_email";

export const getStoredCustomerContact = (): StoredCustomerContact | null => {
  if (typeof window === "undefined") return null;

  try {
    const localUserStr = localStorage.getItem("user");
    if (localUserStr) {
      const parsed = JSON.parse(localUserStr);
      const phone = parsed.phone || parsed.phoneNumber || parsed.mobile;
      if (phone && String(phone).trim().length >= 10) {
        return {
          name: parsed.name || parsed.firstName || "",
          email: parsed.email || "",
          phone: String(phone).trim(),
        };
      }
    }

    const savedPhone = localStorage.getItem(STORAGE_KEY_PHONE);
    if (savedPhone && savedPhone.trim().length >= 10) {
      return {
        phone: savedPhone.trim(),
        name: localStorage.getItem(STORAGE_KEY_NAME) || "",
        email: localStorage.getItem(STORAGE_KEY_EMAIL) || "",
      };
    }
  } catch (err) {
    console.error("Error reading stored contact:", err);
  }

  return null;
};

export const saveStoredCustomerContact = (contact: StoredCustomerContact): void => {
  if (typeof window === "undefined") return;

  try {
    if (contact.phone) {
      const cleanPhone = contact.phone.trim();
      localStorage.setItem(STORAGE_KEY_PHONE, cleanPhone);
      document.cookie = `${STORAGE_KEY_PHONE}=${encodeURIComponent(cleanPhone)}; path=/; max-age=31536000; SameSite=Lax`;
    }
    if (contact.name) {
      const cleanName = contact.name.trim();
      localStorage.setItem(STORAGE_KEY_NAME, cleanName);
      document.cookie = `${STORAGE_KEY_NAME}=${encodeURIComponent(cleanName)}; path=/; max-age=31536000; SameSite=Lax`;
    }
    if (contact.email) {
      const cleanEmail = contact.email.trim();
      localStorage.setItem(STORAGE_KEY_EMAIL, cleanEmail);
      document.cookie = `${STORAGE_KEY_EMAIL}=${encodeURIComponent(cleanEmail)}; path=/; max-age=31536000; SameSite=Lax`;
    }
    localStorage.setItem("ig_buyer_verified", "true");
    document.cookie = "ig_buyer_verified=true; path=/; max-age=315360000; SameSite=Lax";
  } catch (err) {
    console.error("Error saving stored contact:", err);
  }
};

export const logWhatsAppInquiry = async (payload: WhatsAppInquiryPayload): Promise<void> => {
  try {
    const body = {
      name: payload.userName?.trim() || "WhatsApp Visitor",
      email: payload.userEmail?.trim() || "whatsapp@visitor.optimaconnect.in",
      phone: payload.userPhone?.trim() || "WhatsApp Click",
      quantity: 1,
      message: payload.message || "Inquired via WhatsApp",
      productId: payload.productId || undefined,
      productName: payload.productName || undefined,
      productCategory: payload.productCategory || undefined,
      source: "whatsapp",
      status: "pending",
    };

    await fetch("/api/inquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    });
  } catch (error) {
    console.warn("Failed to log WhatsApp inquiry:", error);
  }
};
