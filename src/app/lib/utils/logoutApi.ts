import axios from "axios";
import { logoutUser } from "@/app/lib/redux/features/authSlice";

export const callLogoutApi = async (): Promise<void> => {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (apiUrl && typeof window !== "undefined") {
      await axios.post(
        `${apiUrl}/auth/logout`,
        {},
        { withCredentials: true }
      );
    }
  } catch {
  }
};

export const handleUserLogout = async (
  dispatch?: any,
  redirectPath: string = "/login"
): Promise<void> => {
  try {
    await callLogoutApi();
  } catch {
  } finally {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("user");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("role");
        localStorage.removeItem("cart");
        sessionStorage.clear();
      } catch {
      }
    }
    if (dispatch) {
      try {
        dispatch(logoutUser());
      } catch {
      }
    }
    if (typeof window !== "undefined") {
      window.location.href = redirectPath;
    }
  }
};

