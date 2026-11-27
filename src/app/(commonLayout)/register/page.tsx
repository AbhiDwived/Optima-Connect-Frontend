import { Metadata } from "next";
import RegisterForm from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create Your Account",
  description: "Sign up for a free Optima Connect account to buy industrial tools, hardware, and safety equipment from genuine brands, delivered across India.",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/register",
  },
};

export default function RegisterPage() {
  return <RegisterForm />;
}
