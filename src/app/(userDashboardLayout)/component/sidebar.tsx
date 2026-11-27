"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FiShoppingCart,
  FiHeart,
  FiLogOut,
  FiPackage,
  FiMenu,
  FiMessageSquare,
} from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { RootState } from "@/app/lib/redux/store";
import toast from "@/app/lib/toast";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";

const UserDashboard = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const reduxUser = useSelector((state: RootState) => state.auth.user);
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(
    reduxUser
  );
  const [orders, setOrders] = useState(5);
  const [wishlist, setWishlist] = useState(3);
  const [totalSpend, setTotalSpend] = useState(500);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    setUser(reduxUser);
  }, [reduxUser]);

  const handleLogout = async () => {
    toast.success("Logged out successfully");
    await handleUserLogout(dispatch);
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      <div
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed inset-0 z-10 bg-gray-800 bg-opacity-50 md:hidden transition-transform duration-300`}
        onClick={() => setSidebarOpen(false)}
      />
      <div
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed left-0 top-0 bottom-0 w-64 bg-white shadow-lg p-6 transition-transform duration-300 md:translate-x-0 md:w-64 md:block z-20`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800">User Panel</h2>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden text-gray-800"
          >
            <FiMenu className="text-3xl" />
          </button>
        </div>
        <nav className="mt-6">
          <ul>
            <li>
              <Link
                href="/dashboard"
                className="text-gray-800 hover:text-orange-500 block py-2 px-4 rounded-lg flex items-center"
              >
                <FiPackage className="mr-2" />
                Dashboard
              </Link>
            </li>
            <li>
              <Link
                href="/order-history"
                className="text-gray-800 hover:text-orange-500 block py-2 px-4 rounded-lg flex items-center"
              >
                <FiShoppingCart className="mr-2" />
                Orders
              </Link>
            </li>
            <li>
              <Link
                href="/my-inquiries"
                className="text-gray-800 hover:text-orange-500 block py-2 px-4 rounded-lg flex items-center"
              >
                <FiMessageSquare className="mr-2" />
                Bulk Inquiries
              </Link>
            </li>
            <li>
              <Link
                href="/wishlist"
                className="text-gray-800 hover:text-orange-500 block py-2 px-4 rounded-lg flex items-center"
              >
                <FiHeart className="mr-2" />
                Wishlist
              </Link>
            </li>
            <li>
              <button
                onClick={handleLogout}
                className="text-red-500 hover:text-red-600 block py-2 px-4 rounded-lg w-full text-left flex items-center"
              >
                <FiLogOut className="mr-2" />
                Logout
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <div className="flex-1 p-6 md:ml-64">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">
          User Dashboard
        </h1>
        {user && (
          <h2 className="text-lg text-gray-600 mb-4">Welcome, {user.name}!</h2>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-4 rounded-lg shadow-md flex items-center">
            <FiPackage className="text-3xl text-orange-500 mr-4" />
            <div>
              <h3 className="text-xl font-semibold">Total Orders</h3>
              <p className="text-gray-600">{orders}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-md flex items-center">
            <FiShoppingCart className="text-3xl text-orange-500 mr-4" />
            <div>
              <h3 className="text-xl font-semibold">Total Spend</h3>
              <p className="text-gray-600">${totalSpend}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-md flex items-center">
            <FiHeart className="text-3xl text-orange-500 mr-4" />
            <div>
              <h3 className="text-xl font-semibold">Wishlist Items</h3>
              <p className="text-gray-600">{wishlist}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-4">
          <Link href="/order-history" className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors">
            View Orders
          </Link>
          <Link href="/my-inquiries" className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
            My Inquiries
          </Link>
          <Link href="/wishlist" className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors inline-block">
            Manage Wishlist
          </Link>
          <button
            onClick={handleLogout}
            className="bg-red-500 text-white px-4 py-2 rounded-lg flex items-center hover:bg-red-600 transition-colors"
          >
            <FiLogOut className="mr-2" /> Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
