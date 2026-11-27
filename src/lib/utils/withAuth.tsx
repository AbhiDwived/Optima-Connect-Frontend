"use client";

import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RootState } from "@/app/lib/redux/store";
import { Loader2 } from "lucide-react";

interface Props {
  children: React.ReactNode;
  requiredRoles: ('admin' | 'user' | 'seller' | 'marketing')[]; 
}

const WithAuth = ({ children, requiredRoles }: Props) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (!isInitialized) return;

    if (!user) {
      router.push("/login");
      return;
    }
    
    if (!requiredRoles.includes(user.role as 'admin' | 'user' | 'seller' | 'marketing')) {
      router.push("/unauthorized");
      return;
    }
    
    setIsChecking(false);
  }, [user, isInitialized, requiredRoles, router]);

  if (!isInitialized || isChecking || !user || !requiredRoles.includes(user.role as 'admin' | 'user' | 'seller' | 'marketing')) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#F6550C]" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default WithAuth;