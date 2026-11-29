"use client";

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import { updateUser } from '@/app/lib/redux/features/authSlice';
import { MapPin, Plus, Edit, Trash2, Home, Briefcase, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import LocationService from './LocationService';

interface Address {
  _id: string;
  name: string;
  phone: string;
  pincode: string;
  locality: string;
  address: string;
  city: string;
  state: string;
  landmark?: string;
  alternatePhone?: string;
  addressType: 'Home' | 'Work';
  isDefault: boolean;
}

interface AddressFormData {
  name: string;
  phone: string;
  pincode: string;
  locality: string;
  address: string;
  city: string;
  state: string;
  landmark: string;
  alternatePhone: string;
  addressType: 'Home' | 'Work';
}

interface AddressManagerProps {
  onAddressSelect?: (address: Address) => void;
  selectedAddressId?: string;
}

const AddressManager: React.FC<AddressManagerProps> = ({ onAddressSelect, selectedAddressId }) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<AddressFormData>({
    name: '',
    phone: '',
    pincode: '',
    locality: '',
    address: '',
    city: '',
    state: '',
    landmark: '',
    alternatePhone: '',
    addressType: 'Home'
  });

  const states = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", 
    "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", 
    "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", 
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", 
    "Uttarakhand", "West Bengal", "Delhi"
  ];

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/address`, {
        withCredentials: true,
      });
      setAddresses(response.data.data);
    } catch (error) {

    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingAddress) {
        await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/address/${editingAddress._id}`, formData, {
          withCredentials: true,
        });
        toast.success('Address updated successfully');
      } else {
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/address`, formData, {
          withCredentials: true,
        });
        toast.success('Address added successfully');
      }

      if (user && formData.phone && (!user.phone || ['Not provided', 'google-auth'].includes(user.phone))) {
        dispatch(updateUser({ ...user, phone: formData.phone }));
      }

      resetForm();
      fetchAddresses();
    } catch (error) {
      toast.error('Error saving address');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/address/${id}`, {
        withCredentials: true,
      });
      toast.success('Address deleted successfully');
      fetchAddresses();
    } catch (error) {
      toast.error('Error deleting address');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/address/${id}/default`, {}, {
        withCredentials: true,
      });
      toast.success('Default address updated');
      fetchAddresses();
    } catch (error) {
      toast.error('Error updating default address');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      pincode: '',
      locality: '',
      address: '',
      city: '',
      state: '',
      landmark: '',
      alternatePhone: '',
      addressType: 'Home'
    });
    setShowForm(false);
    setEditingAddress(null);
  };

  const handleEdit = (address: Address) => {
    setFormData({
      name: address.name,
      phone: address.phone,
      pincode: address.pincode,
      locality: address.locality,
      address: address.address,
      city: address.city,
      state: address.state,
      landmark: address.landmark || '',
      alternatePhone: address.alternatePhone || '',
      addressType: address.addressType
    });
    setEditingAddress(address);
    setShowForm(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Delivery Address</h3>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-navy-600 text-white rounded-lg hover:bg-navy-700"
        >
          <Plus size={16} />
          Add New Address
        </button>
      </div>

      <div className="space-y-3">
        {addresses.map((address) => (
          <div
            key={address._id}
            className={`border rounded-lg p-4 cursor-pointer transition-colors ${
              selectedAddressId === address._id 
                ? 'border-navy-500 bg-navy-50' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => onAddressSelect?.(address)}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  {address.addressType === 'Home' ? (
                    <Home size={16} className="text-green-600" />
                  ) : (
                    <Briefcase size={16} className="text-navy-600" />
                  )}
                  <span className="font-medium">{address.name}</span>
                  <span className="text-sm text-gray-600">{address.phone}</span>
                  {address.isDefault && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-700">
                  {address.address}, {address.locality}
                  {address.landmark && `, Near ${address.landmark}`}
                </p>
                <p className="text-sm text-gray-600">
                  {address.city}, {address.state} - {address.pincode}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                {selectedAddressId === address._id && (
                  <Check size={20} className="text-navy-600" />
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(address);
                  }}
                  aria-label="Edit address"
                  className="p-1 text-gray-500 hover:text-navy-600"
                >
                  <Edit size={16} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(address._id);
                  }}
                  aria-label="Delete address"
                  className="p-1 text-gray-500 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
                {!address.isDefault && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetDefault(address._id);
                    }}
                    className="text-xs px-2 py-1 border border-gray-300 rounded hover:bg-gray-50"
                  >
                    Set Default
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">
              {editingAddress ? 'Edit Address' : 'Add New Address'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <LocationService
                  onLocationSelect={(locationData) => {
                    setFormData(prev => ({
                      ...prev,
                      address: locationData.address,
                      city: locationData.city,
                      state: locationData.state,
                      pincode: locationData.pincode,
                      locality: locationData.locality
                    }));
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">10-digit mobile number *</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Pincode *</label>
                  <input
                    type="text"
                    required
                    pattern="[0-9]{6}"
                    value={formData.pincode}
                    onChange={(e) => setFormData({...formData, pincode: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Locality *</label>
                  <input
                    type="text"
                    required
                    value={formData.locality}
                    onChange={(e) => setFormData({...formData, locality: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1">Address (Area and Street) *</label>
                  <textarea
                    required
                    rows={2}
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">City/District/Town *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({...formData, city: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">State *</label>
                  <select
                    required
                    value={formData.state}
                    onChange={(e) => setFormData({...formData, state: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  >
                    <option value="">--Select State--</option>
                    {states.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Landmark (Optional)</label>
                  <input
                    type="text"
                    value={formData.landmark}
                    onChange={(e) => setFormData({...formData, landmark: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Alternate Phone (Optional)</label>
                  <input
                    type="tel"
                    pattern="[0-9]{10}"
                    value={formData.alternatePhone}
                    onChange={(e) => setFormData({...formData, alternatePhone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-2">Address Type</label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="Home"
                        checked={formData.addressType === 'Home'}
                        onChange={(e) => setFormData({...formData, addressType: e.target.value as 'Home' | 'Work'})}
                        className="mr-2"
                      />
                      Home
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="Work"
                        checked={formData.addressType === 'Work'}
                        onChange={(e) => setFormData({...formData, addressType: e.target.value as 'Home' | 'Work'})}
                        className="mr-2"
                      />
                      Work
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-navy-600 text-white rounded-md hover:bg-navy-700 disabled:bg-gray-400"
                >
                  {loading ? 'Saving...' : 'SAVE'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddressManager;