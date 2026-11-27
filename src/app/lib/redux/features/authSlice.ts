import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface User {
	email: string;
	role: string;
	name?: string;
	_id?: string;
	id?: string;
	phone?: string;
	[key: string]: any;
}

export interface AuthState {
	user: User | null;
	token: string | null;
	isInitialized: boolean;
}

const initialState: AuthState = {
	user: null,
	token: null,
	isInitialized: false,
};

const authSlice = createSlice({
	name: "auth",
	initialState,
	reducers: {
		loginUser: (state, action: PayloadAction<{ user: User; token: string }>) => {
			state.user = action.payload.user;
			state.token = action.payload.token;
			state.isInitialized = true;
			if (typeof window !== "undefined") {
				try {
					localStorage.setItem("user", JSON.stringify(action.payload.user));
					localStorage.setItem("ig_buyer_verified", "true");
					document.cookie = "ig_buyer_verified=true; path=/; max-age=315360000; SameSite=Lax";
					if (action.payload.user?.phone) {
						localStorage.setItem("optima_customer_phone", String(action.payload.user.phone));
					}
				} catch {}
			}
		},
		logoutUser: (state) => {
			state.user = null;
			state.token = null;
			state.isInitialized = true;
			if (typeof window !== "undefined") {
				try {
					localStorage.removeItem("user");
					localStorage.removeItem("accessToken");
					localStorage.removeItem("role");
					localStorage.removeItem("rememberPassword");
				} catch {}
			}
		},
		updateUser: (state, action: PayloadAction<User>) => {
			state.user = action.payload;
			if (typeof window !== "undefined") {
				try {
					localStorage.setItem("user", JSON.stringify(action.payload));
				} catch {}
			}
		},
		setInitialized: (state, action: PayloadAction<boolean>) => {
			state.isInitialized = action.payload;
		},
	},
});

export const { loginUser, logoutUser, updateUser, setInitialized } = authSlice.actions;
export default authSlice.reducer;
