"use client";

import React from "react";
import { MapPin, Check, Home, Briefcase, Edit, Trash2 } from "lucide-react";

export interface AddressItem {
  _id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  district?: string;
  landmark?: string;
  companyName?: string;
  gstNumber?: string;
  addressType?: "Home" | "Work" | "Other";
  isDefault?: boolean;
}

interface SavedAddressesListProps {
  addresses: AddressItem[];
  selectedAddress: AddressItem | null;
  onSelectAddress: (address: AddressItem) => void;
  onEditAddress: (address: AddressItem) => void;
  onDeleteAddress: (addressId: string) => void;
}

export const SavedAddressesList: React.FC<SavedAddressesListProps> = ({
  addresses,
  selectedAddress,
  onSelectAddress,
  onEditAddress,
  onDeleteAddress,
}) => {
  if (!addresses || addresses.length === 0) return null;

  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-2">
        <MapPin className="w-5 h-5 text-blue-500" />
        <h3 className="text-lg font-semibold text-gray-700">Saved Addresses</h3>
      </div>
      <div className="space-y-2">
        {addresses.map((address) => {
          const isSelected = selectedAddress?._id === address._id;
          return (
            <div
              key={address._id}
              className={`border rounded-lg p-3 cursor-pointer transition-colors relative ${
                isSelected
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => onSelectAddress(address)}
            >
              {isSelected && (
                <div className="absolute -top-2 -right-2 bg-blue-500 text-white rounded-full p-1 shadow-sm">
                  <Check size={16} />
                </div>
              )}

              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className={`p-1 rounded ${
                        address.addressType === "Home"
                          ? "bg-green-100 text-green-600"
                          : "bg-blue-100 text-blue-600"
                      }`}
                    >
                      {address.addressType === "Home" ? (
                        <Home size={14} />
                      ) : (
                        <Briefcase size={14} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-800">{address.name}</span>
                        {address.isDefault && (
                          <span className="px-2 py-0.5 bg-green-500 text-white text-xs rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                      <span className="text-sm text-gray-600">{address.phone}</span>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded p-2">
                    <p className="text-sm text-gray-700">
                      {address.address}
                      {address.landmark && (
                        <span className="text-blue-600">, Near {address.landmark}</span>
                      )}
                    </p>
                    <p className="text-sm text-gray-600">
                      {address.city}, {address.state} -{" "}
                      <span className="font-semibold">{address.pincode}</span>
                    </p>
                  </div>
                </div>

                <div className="flex gap-1 ml-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditAddress(address);
                    }}
                    className="p-1 text-gray-500 hover:text-blue-600 rounded transition-colors"
                    title="Edit Address"
                    aria-label="Edit Address"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAddress(address._id);
                    }}
                    className="p-1 text-gray-500 hover:text-red-600 rounded transition-colors"
                    title="Delete Address"
                    aria-label="Delete Address"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SavedAddressesList;
