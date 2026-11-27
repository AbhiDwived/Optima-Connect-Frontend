"use client";

import React, { useState } from 'react';
import { MapPin, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

interface LocationServiceProps {
  onLocationSelect: (locationData: {
    address: string;
    city: string;
    state: string;
    pincode: string;
    locality: string;
  }) => void;
}

const LocationService: React.FC<LocationServiceProps> = ({ onLocationSelect }) => {
  const [loading, setLoading] = useState(false);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by this browser');
      return;
    }

    requestLocation();
  };

  const requestLocation = () => {
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1&accept-language=en`
          );

          if (!response.ok) {
            throw new Error('Failed to get location details');
          }

          const data = await response.json();
          const addr = data.address || {};

          if (!addr.postcode && !addr.city && !addr.state) {
            throw new Error('No address found for this location');
          }

          const dedupe = (parts: (string | undefined)[]) =>
            parts.filter((part, index, all) => Boolean(part) && all.indexOf(part) === index);

          let addressParts = dedupe([
            addr.house_number,
            addr.road,
            addr.neighbourhood,
            addr.quarter,
            addr.suburb,
            addr.city_district,
          ]);

          if (addressParts.length === 0) {
            addressParts = dedupe([addr.county, addr.state_district]);
          }
          const address = addressParts.length > 0 ? addressParts.join(', ') : (data.display_name || '');

          const locationData = {
            address,
            city: addr.city || addr.town || addr.village || addr.county || '',
            state: addr.state || '',
            pincode: addr.postcode || '',
            locality: addr.suburb || addr.neighbourhood || addr.city_district || addr.county || addr.state_district || ''
          };

          onLocationSelect(locationData);
          toast.success('Location detected successfully!');

        } catch (error) {

          toast.error('Failed to get location details');
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        setLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error(
              'Location is blocked for this site. Click the lock icon next to the address bar, allow Location, then try again.',
              { duration: 6000 }
            );
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error('Location information is unavailable');
            break;
          case error.TIMEOUT:
            toast.error('Location request timed out');
            break;
          default:
            toast.error('An unknown error occurred while getting location');
            break;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  return (
    <button
      onClick={getCurrentLocation}
      disabled={loading}
      className="flex items-center gap-2 px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? (
        <Loader size={16} className="animate-spin" />
      ) : (
        <MapPin size={16} />
      )}
      {loading ? 'Getting location...' : 'Use my current location'}
    </button>
  );
};

export default LocationService;