"use client";

import { useState, useEffect } from "react";

interface HSNValidatorProps {
  initialHSN?: string;
  onHSNSelect: (hsnCode: string, gstRate: number) => void;
}

const HSNValidator = ({ initialHSN = "", onHSNSelect }: HSNValidatorProps) => {
  const [hsnCode, setHsnCode] = useState(initialHSN);
  const [gstRate, setGstRate] = useState(18);
  const [isValid, setIsValid] = useState(false);

  const commonHSN = [
    { code: "6203", description: "Men's suits, jackets, blazers", gst: 12 },
    { code: "6204", description: "Women's suits, jackets, blazers", gst: 12 },
    { code: "6109", description: "T-shirts, singlets", gst: 12 },
    { code: "6110", description: "Jerseys, pullovers, cardigans", gst: 12 },
    { code: "6402", description: "Footwear with outer soles", gst: 18 },
    { code: "8517", description: "Mobile phones, headphones", gst: 18 },
    { code: "8471", description: "Computers, laptops", gst: 18 },
    { code: "9404", description: "Mattresses, cushions", gst: 18 },
    { code: "3304", description: "Beauty, makeup products", gst: 18 },
    { code: "2106", description: "Food preparations", gst: 18 }
  ];

  useEffect(() => {
    const isValidHSN = /^\d{4}(\d{2})?(\d{2})?$/.test(hsnCode);
    setIsValid(isValidHSN);
    
    if (isValidHSN) {
      onHSNSelect(hsnCode, gstRate);
    }
  }, [hsnCode, gstRate, onHSNSelect]);

  const handleHSNSelect = (code: string, rate: number) => {
    setHsnCode(code);
    setGstRate(rate);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <input
            type="text"
            placeholder="HSN Code (e.g., 6203)"
            value={hsnCode}
            onChange={(e) => setHsnCode(e.target.value)}
            className={`w-full p-3 border rounded-md focus:outline-none focus:ring-2 ${
              isValid ? 'border-green-300 focus:ring-green-500' : 'border-gray-300 focus:ring-navy-500'
            }`}
          />
          {hsnCode && (
            <span className={`text-sm ${isValid ? 'text-green-600' : 'text-red-600'}`}>
              {isValid ? '✓ Valid HSN' : '✗ Invalid HSN'}
            </span>
          )}
        </div>
        <div>
          <input
            type="number"
            placeholder="GST Rate (%)"
            value={gstRate}
            onChange={(e) => setGstRate(Number(e.target.value))}
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-navy-500"
          />
        </div>
      </div>
      
      <div className="bg-gray-50 p-4 rounded-md">
        <h4 className="font-medium text-gray-700 mb-2">Common HSN Codes:</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
          {commonHSN.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => handleHSNSelect(item.code, item.gst)}
              className="text-left p-2 hover:bg-navy-50 rounded text-sm border"
            >
              <span className="font-medium">{item.code}</span> - {item.description} ({item.gst}%)
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HSNValidator;