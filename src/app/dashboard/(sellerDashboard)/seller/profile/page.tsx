"use client";

import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import axios from "axios";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import { Check, X } from "lucide-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";

const SellerProfile = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const [loading, setLoading] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [gstinVerifying, setGstinVerifying] = useState(false);
  const [gstinValid, setGstinValid] = useState<boolean | null>(null);
  const [pickupLocationStatus, setPickupLocationStatus] = useState<{
    registered: boolean;
    pickupLocation: string | null;
  } | null>(null);
  const [syncingPickupLocation, setSyncingPickupLocation] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'logo' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      const folder = field === 'logo' ? 'seller-logos' : 'seller-banners';
      const imageUrl = await uploadImageToS3(file, folder);
      setProfileData(prev => ({
        ...prev,
        brand: { ...prev.brand, [field]: imageUrl }
      }));
      toast.success(`${field === 'logo' ? 'Logo' : 'Banner'} uploaded successfully`);
    } catch (error: any) {
      toast.error(error.message || 'Image upload failed');
    } finally {
      setLoading(false);
    }
  };
  const [profileData, setProfileData] = useState({
    userEmail: user?.email || "",
    brand: {
      name: "",
      slug: "",
      logo: "",
      banner: "",
      tagline: "",
      description: "",
      phone: "",
      whatsapp: "",
      address: {
        companyName: "",
        contactPerson: "",
        streetAddress: "",
        city: "",
        state: "",
        postalCode: "",
      },
      socialLinks: {
        facebook: "",
        instagram: "",
      },
      gstin: "",
      pan: "",
      cin: "",
      legalName: "",
    },
  });

  useEffect(() => {
    checkExistingProfile();
    fetchPickupLocationStatus();
    loadStates();
  }, [user?.email]);

  useEffect(() => {
    if (profileData.brand.address?.state) {
      loadCities(profileData.brand.address.state);
    } else {
      setCities([]);
    }
  }, [profileData.brand.address?.state]);

  const loadStates = async () => {
    try {
      const { State } = await import('country-state-city');
      const indianStates = State.getStatesOfCountry('IN');
      setStates(indianStates.map(state => state.name));
    } catch (error) {
      console.error('Error loading states:', error);
    }
  };

  const loadCities = async (stateName: string) => {
    if (!stateName) {
      setCities([]);
      return;
    }
    
    setLoadingCities(true);
    try {
      const { State, City } = await import('country-state-city');
      const indianStates = State.getStatesOfCountry('IN');
      const selectedState = indianStates.find(state => state.name === stateName);
      
      if (selectedState) {
        const stateCities = City.getCitiesOfState('IN', selectedState.isoCode);
        setCities(stateCities.map(city => city.name));
      } else {
        setCities([]);
      }
    } catch (error) {
      console.error('Error loading cities:', error);
      setCities([]);
    } finally {
      setLoadingCities(false);
    }
  };

  const validateGSTIN = (gstin: string): boolean => {
    if (!gstin || gstin.length !== 15) return false;
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstinRegex.test(gstin);
  };

  const verifyGSTIN = async (gstin: string) => {
    if (!gstin || gstin.length !== 15) {
      setGstinValid(false);
      return;
    }
    
    if (!validateGSTIN(gstin)) {
      setGstinValid(false);
      return;
    }
    
    setGstinVerifying(true);
    try {
      setGstinValid(true);
    } catch (error) {
      setGstinValid(false);
    } finally {
      setGstinVerifying(false);
    }
  };

  const checkExistingProfile = async () => {
    if (!user?.email) return;

    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${user.email}`,
        { validateStatus: (status) => status < 500 }
      );

      if (response.status === 200 && response.data?.success) {
        setHasProfile(true);
        setProfileData(response.data.data);
      }
    } catch (error) {
      setHasProfile(false);
    }
  };

  const fetchPickupLocationStatus = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/pickup-location`,
        {
          withCredentials: true,
          validateStatus: (status) => status < 500,
        }
      );

      if (response.status === 200 && response.data?.success) {
        setPickupLocationStatus(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching pickup location status:", error);
    }
  };

  const handleSyncPickupLocation = async () => {
    setSyncingPickupLocation(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/seller/pickup-location/sync`,
        {},
        {
          withCredentials: true,
        }
      );

      const pickupLocation = response.data?.data?.pickupLocation;
      setPickupLocationStatus({ registered: true, pickupLocation: pickupLocation || null });
      toast.success("✅ Pickup location registered with Shiprocket!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "❌ Failed to register pickup location");
    } finally {
      setSyncingPickupLocation(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('brand.')) {
      const field = name.split('.')[1];
      setProfileData(prev => ({
        ...prev,
        brand: { ...prev.brand, [field]: value }
      }));
    } else if (name.startsWith('socialLinks.')) {
      const field = name.split('.')[1];
      setProfileData(prev => ({
        ...prev,
        brand: { 
          ...prev.brand, 
          socialLinks: { ...prev.brand.socialLinks, [field]: value }
        }
      }));
    } else if (name.startsWith('address.')) {
      const field = name.split('.')[1];
      setProfileData(prev => ({
        ...prev,
        brand: { 
          ...prev.brand, 
          address: { ...prev.brand.address, [field]: value }
        }
      }));
    } else if (name.startsWith('gst.')) {
      const field = name.split('.')[1];
      setProfileData(prev => ({
        ...prev,
        brand: { 
          ...prev.brand, 
          [field]: value
        }
      }));
    } else {
      setProfileData(prev => ({ ...prev, [name]: value }));
    }
  };

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
  };

  const handleBrandNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setProfileData(prev => ({
      ...prev,
      brand: {
        ...prev.brand,
        name,
        slug: generateSlug(name)
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const url = hasProfile 
        ? `${process.env.NEXT_PUBLIC_API_URL}/seller/update-profile/${user?.email}`
        : `${process.env.NEXT_PUBLIC_API_URL}/seller/create-profile`;
      
      const method = hasProfile ? 'put' : 'post';
      
      const response = await axios[method](
        url,
        profileData,
        {
          withCredentials: true,
        }
      );

      if (response.status === 201 || response.status === 200) {
        toast.success(hasProfile ? "✅ Profile updated successfully!" : "✅ Seller profile created successfully!");
        setHasProfile(true);
        setIsEditing(false);
        if (!hasProfile) {
          window.location.reload();
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "❌ Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  if (hasProfile && !isEditing) {
    return (
      <div className="p-8 bg-white rounded-lg shadow-md max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Seller Profile</h2>
          <button
            onClick={() => setIsEditing(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
          >
            Edit Profile
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Brand Name</label>
            <p className="mt-1 text-lg text-gray-900">{profileData.brand.name}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Brand Slug</label>
            <p className="mt-1 text-lg text-blue-600">{profileData.brand.slug}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Store URL</label>
            <p className="mt-1 text-lg text-green-600">
              {window.location.origin}/stores/{profileData.brand.slug}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <p className="mt-1 text-gray-900">{profileData.brand.description}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Company Address</label>
            <div className="mt-1 text-gray-900 space-y-1">
              <p><strong>Company:</strong> {profileData.brand.address?.companyName}</p>
              <p><strong>Contact:</strong> {profileData.brand.address?.contactPerson}</p>
              <p><strong>Address:</strong> {profileData.brand.address?.streetAddress}</p>
              <p><strong>City:</strong> {profileData.brand.address?.city}, {profileData.brand.address?.state} {profileData.brand.address?.postalCode}</p>
            </div>
            {pickupLocationStatus?.registered ? (
              <div className="mt-2 text-sm bg-green-50 border border-green-200 text-green-800 rounded-md px-3 py-2">
                ✅ Pickup location registered with Shiprocket: <strong>{pickupLocationStatus.pickupLocation}</strong>
              </div>
            ) : pickupLocationStatus ? (
              <div className="mt-2 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                <p className="text-sm text-amber-800">
                  ⚠️ This warehouse address isn&apos;t registered with Shiprocket yet. Register it to enable Shiprocket shipping.
                </p>
                <button
                  onClick={handleSyncPickupLocation}
                  disabled={syncingPickupLocation}
                  className="mt-2 text-xs bg-amber-600 text-white px-3 py-1.5 rounded-md hover:bg-amber-700 disabled:opacity-50"
                >
                  {syncingPickupLocation ? "Registering..." : "Register Pickup Location"}
                </button>
              </div>
            ) : null}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">GST Information</label>
            <div className="mt-1 text-gray-900 space-y-1">
              <p><strong>GSTIN:</strong> {profileData.brand.gstin || 'Not provided'}</p>
              <p><strong>PAN:</strong> {profileData.brand.pan || 'Not provided'}</p>
              <p><strong>CIN:</strong> {profileData.brand.cin || 'Not provided'}</p>
              <p><strong>Legal Name:</strong> {profileData.brand.legalName || 'Not provided'}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone</label>
              <p className="mt-1 text-gray-900">{profileData.brand.phone}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">WhatsApp</label>
              <p className="mt-1 text-gray-900">{profileData.brand.whatsapp}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white rounded-lg shadow-md max-w-2xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          {hasProfile ? 'Edit Seller Profile' : 'Create Seller Profile'}
        </h2>
        {hasProfile && (
          <button
            onClick={() => setIsEditing(false)}
            className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition"
          >
            Cancel
          </button>
        )}
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-700">Brand Information</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Brand Name *
            </label>
            <input
              type="text"
              name="brand.name"
              value={profileData.brand.name}
              onChange={handleBrandNameChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your brand name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Brand Slug (Auto-generated)
            </label>
            <input
              type="text"
              name="brand.slug"
              value={profileData.brand.slug}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="brand-slug"
            />
            <p className="text-sm text-gray-500 mt-1">
              Your store will be available at: /store/{profileData.brand.slug}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Brand Description *
            </label>
            <textarea
              name="brand.description"
              value={profileData.brand.description}
              onChange={handleInputChange}
              required
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe your brand"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Brand Tagline
            </label>
            <input
              type="text"
              name="brand.tagline"
              value={profileData.brand.tagline}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="A catchy tagline for your brand"
            />
          </div>

          <div className="space-y-4">
            <h4 className="text-md font-semibold text-gray-700">Company Address</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Name *
                </label>
                <input
                  type="text"
                  name="address.companyName"
                  value={profileData.brand.address?.companyName || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your company name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Person *
                </label>
                <input
                  type="text"
                  name="address.contactPerson"
                  value={profileData.brand.address?.contactPerson || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Contact person name"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Street Address *
              </label>
              <input
                type="text"
                name="address.streetAddress"
                value={profileData.brand.address?.streetAddress || ''}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Street address"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City *
                </label>
                <select
                  name="address.city"
                  value={profileData.brand.address?.city || ''}
                  onChange={handleInputChange}
                  required
                  disabled={loadingCities || !profileData.brand.address?.state}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                >
                  <option value="">{loadingCities ? 'Loading cities...' : 'Select a city'}</option>
                  {cities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
                {!profileData.brand.address?.state && (
                  <p className="text-xs text-gray-500 mt-1">Please select a state first.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State *
                </label>
                <select
                  name="address.state"
                  value={profileData.brand.address?.state || ''}
                  onChange={(e) => {
                    const newState = e.target.value;
                    setProfileData(prev => ({
                      ...prev,
                      brand: {
                        ...prev.brand,
                        address: {
                          ...prev.brand.address,
                          state: newState,
                          city: '' 
                        }
                      }
                    }));
                  }}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a state</option>
                  {states.map(state => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Postal/ZIP Code *
                </label>
                <input
                  type="text"
                  name="address.postalCode"
                  value={profileData.brand.address?.postalCode || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Postal/ZIP code"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Logo *
            </label>
            <div className="flex items-center gap-4">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'logo')}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {profileData.brand.logo && (
                <img src={profileData.brand.logo} alt="Logo preview" className="w-16 h-16 object-cover rounded-md" />
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Banner *
            </label>
            <div className="flex flex-col gap-4">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'banner')}
                className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {profileData.brand.banner && (
                <img src={profileData.brand.banner} alt="Banner preview" className="w-full h-32 object-cover rounded-md" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number *
              </label>
              <input
                type="tel"
                name="brand.phone"
                value={profileData.brand.phone}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Phone number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                WhatsApp Number *
              </label>
              <input
                type="tel"
                name="brand.whatsapp"
                value={profileData.brand.whatsapp}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="WhatsApp number"
              />
            </div>
          </div>

        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-700">GST Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                GSTIN *
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    name="gst.gstin"
                    value={profileData.brand.gstin || ''}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase();
                      const syntheticEvent = {
                        target: { name: e.target.name, value }
                      } as React.ChangeEvent<HTMLInputElement>;
                      handleInputChange(syntheticEvent);
                      setGstinValid(null);
                    }}
                    required
                    maxLength={15}
                    className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      gstinValid === true ? 'border-green-500 focus:ring-green-500' :
                      gstinValid === false ? 'border-red-500 focus:ring-red-500' :
                      'border-gray-300 focus:ring-blue-500'
                    }`}
                    placeholder="22AAAAA0000A1Z5"
                  />
                  {gstinVerifying && (
                    <div className="absolute right-3 top-3">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    </div>
                  )}
                  {gstinValid === true && (
                    <div className="absolute right-3 top-3 text-green-600">
                      <Check size={16} />
                    </div>
                  )}
                  {gstinValid === false && profileData.brand.gstin && (
                    <div className="absolute right-3 top-3 text-red-600">
                      <X size={16} />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => verifyGSTIN(profileData.brand.gstin || '')}
                  disabled={!profileData.brand.gstin || profileData.brand.gstin.length !== 15 || gstinVerifying}
                  className="px-3 py-2 bg-green-600 text-white text-xs rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {gstinVerifying ? 'Verifying...' : 'Verify'}
                </button>
              </div>
              {gstinValid === false && profileData.brand.gstin && (
                <p className="text-xs text-red-500 mt-1">Invalid GSTIN format</p>
              )}
              {gstinValid === true && (
                <p className="text-xs text-green-600 mt-1">Valid GSTIN format</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                PAN *
              </label>
              <input
                type="text"
                name="gst.pan"
                value={profileData.brand.pan || ''}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="AAAAA0000A"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                CIN
              </label>
              <input
                type="text"
                name="gst.cin"
                value={profileData.brand.cin || ''}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="U12345AB1234PTC123456"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Legal Name *
              </label>
              <input
                type="text"
                name="gst.legalName"
                value={profileData.brand.legalName || ''}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Legal company name"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-700">Social Media Links</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Facebook Page
            </label>
            <input
              type="url"
              name="socialLinks.facebook"
              value={profileData.brand.socialLinks.facebook}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://facebook.com/yourpage"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Instagram Profile
            </label>
            <input
              type="url"
              name="socialLinks.instagram"
              value={profileData.brand.socialLinks.instagram}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://instagram.com/yourprofile"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 px-4 rounded-md font-medium ${
            loading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700'
          } text-white transition-colors`}
        >
          {loading 
            ? (hasProfile ? 'Updating Profile...' : 'Creating Profile...') 
            : (hasProfile ? 'Update Profile' : 'Create Seller Profile')
          }
        </button>
      </form>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <SellerProfile />
    </WithAuth>
  );
}
