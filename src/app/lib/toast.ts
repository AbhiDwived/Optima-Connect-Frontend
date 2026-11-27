import React from "react";
import originalToast from "react-hot-toast";

const defaultStyle = {
  background: "#1f2937",
  color: "#ffffff",
  fontSize: "14px",
  borderRadius: "10px",
};

const normalizeMessage = (message: any) => {
  if (React.isValidElement(message)) {
    return message;
  }
  return typeof message === "string" ? message : String(message || "");
};

interface ToastHelper {
  (message: any, options?: any): string;
  success: (message: any, options?: any) => string;
  error: (message: any, options?: any) => string;
  warn: (message: any, options?: any) => string;
  warning: (message: any, options?: any) => string;
  info: (message: any, options?: any) => string;
  loading: (message: any, options?: any) => string;
  promise: <T>(
    promise: Promise<T>,
    msgs: { loading?: string; pending?: string; success: any; error: any },
    opts?: any
  ) => Promise<T>;
  update: (toastId: string | number, options?: any) => void;
  dismiss: (toastId?: string | number) => void;
}

const toastHelper: ToastHelper = Object.assign(
  (message: any, options?: any) => {
    const text = normalizeMessage(message);
    return originalToast(text, {
      duration: options?.autoClose || options?.duration || 3500,
      position: "top-right",
      style: defaultStyle,
      ...(typeof options === "object" ? options : {}),
    });
  },
  {
    success: (message: any, options?: any) => {
      const text = normalizeMessage(message);
      return originalToast.success(text, {
        duration: options?.autoClose || options?.duration || 3500,
        position: "top-right",
        style: defaultStyle,
        ...(typeof options === "object" ? options : {}),
      });
    },
    error: (message: any, options?: any) => {
      const text = normalizeMessage(message);
      return originalToast.error(text, {
        duration: options?.autoClose || options?.duration || 4000,
        position: "top-right",
        style: defaultStyle,
        ...(typeof options === "object" ? options : {}),
      });
    },
    warn: (message: any, options?: any) => {
      const text = normalizeMessage(message);
      return originalToast(text, {
        duration: options?.autoClose || options?.duration || 3500,
        position: "top-right",
        icon: "⚠️",
        style: defaultStyle,
        ...(typeof options === "object" ? options : {}),
      });
    },
    warning: (message: any, options?: any) => {
      const text = normalizeMessage(message);
      return originalToast(text, {
        duration: options?.autoClose || options?.duration || 3500,
        position: "top-right",
        icon: "⚠️",
        style: defaultStyle,
        ...(typeof options === "object" ? options : {}),
      });
    },
    info: (message: any, options?: any) => {
      const text = normalizeMessage(message);
      return originalToast(text, {
        duration: options?.autoClose || options?.duration || 3500,
        position: "top-right",
        icon: "ℹ️",
        style: defaultStyle,
        ...(typeof options === "object" ? options : {}),
      });
    },
    loading: (message: any, options?: any) => {
      const text = normalizeMessage(message);
      return originalToast.loading(text, {
        position: "top-right",
        style: defaultStyle,
        ...(typeof options === "object" ? options : {}),
      });
    },
    promise: <T>(
      promise: Promise<T>,
      msgs: { loading?: string; pending?: string; success: any; error: any },
      opts?: any
    ) => {
      const normalizedMsgs = {
        loading: msgs.loading || msgs.pending || "Loading...",
        success: msgs.success,
        error: msgs.error,
      };
      return originalToast.promise(promise, normalizedMsgs, {
        style: defaultStyle,
        ...(typeof opts === "object" ? opts : {}),
      });
    },
    update: (toastId: string | number, options?: any) => {
      const idStr = String(toastId);
      if (options?.render) {
        if (options?.type === "success") {
          originalToast.success(options.render, { id: idStr, style: defaultStyle });
        } else if (options?.type === "error") {
          originalToast.error(options.render, { id: idStr, style: defaultStyle });
        } else {
          originalToast(options.render, { id: idStr, style: defaultStyle });
        }
      } else {
        originalToast.dismiss(idStr);
      }
    },
    dismiss: (toastId?: string | number) => {
      originalToast.dismiss(toastId !== undefined ? String(toastId) : undefined);
    },
  }
);

export const showToast = toastHelper;
export const toast = toastHelper;
export default toastHelper;
