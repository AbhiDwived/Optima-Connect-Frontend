import { NextRequest, NextResponse } from 'next/server';
import { FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING_FEE } from '@/lib/constants/shipping';

interface DeliveryEstimate {
  sellerEmail: string;
  sellerName: string;
  items: number;
  estimatedDays: string;
  courierName: string;
  totalWeight?: number;
  shippingCharge?: number;
}

interface CartItem {
  productId: string;
  sellerEmail: string;
  sellerName?: string;
  quantity: number;
  color?: string;
  size?: string;
  innerSlug?: string;
  innerSubSlug?: string;
}

async function getProductWeight(productId: string, cartItem?: CartItem): Promise<number> {
  try {
    const apiUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL;
    const response = await fetch(`${apiUrl}/product/details/${productId}`);
    if (response.ok) {
      const productData = await response.json();
      const product = productData?.data;
      
      if (product) {
        if (cartItem && product.variants && product.variants.length > 0) {
          const matchingVariant = product.variants.find((variant: any) => {
            if (cartItem.innerSlug && variant.innerSlug === cartItem.innerSlug) {
              return true;
            }
            if (cartItem.color && cartItem.size) {
              const variantColors = Array.isArray(variant.color) ? variant.color : [variant.color];
              const variantSizes = Array.isArray(variant.size) ? variant.size : [variant.size];
              return variantColors.includes(cartItem.color) && variantSizes.includes(cartItem.size);
            }
            return false;
          });
          
          if (matchingVariant && matchingVariant.weight) {
            return matchingVariant.weight / 1000;
          }
        }
        
        if (product.weight && product.weight > 0) {
          return product.weight / 1000;
        }
        
        return 0;
      }
    }
  } catch (error) {
  }
  return 0;
}

async function calculateSellerWeight(sellerItems: CartItem[]): Promise<number> {
  let totalWeight = 0;
  
  for (const item of sellerItems) {
    const productWeight = await getProductWeight(item.productId, item);
    totalWeight += productWeight * item.quantity;
  }
  
  return totalWeight;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items, userPincode, userState, userDistrict } = body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No items provided'
      }, { status: 400 });
    }

  const itemsBySeller: { [key: string]: CartItem[] } = {};
  items.forEach((item: CartItem) => {
    if (!itemsBySeller[item.sellerEmail]) {
      itemsBySeller[item.sellerEmail] = [];
    }
    itemsBySeller[item.sellerEmail].push(item);
  });

  const deliveryEstimates: DeliveryEstimate[] = [];
  
  for (const [sellerEmail, sellerItems] of Object.entries(itemsBySeller)) {
    const totalWeight = await calculateSellerWeight(sellerItems);
    const totalItems = sellerItems.reduce((sum, item) => sum + item.quantity, 0);
    
    let dynamicShippingCharge = 0;
    let dynamicSellerName = sellerItems[0]?.sellerName || 'Unknown Seller';
    
    try {
      const firstItem = sellerItems[0];
      const apiUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL;

      
      const productResponse = await fetch(`${apiUrl}/product/details/${firstItem.productId}`);
      
      if (productResponse.ok) {
        const productData = await productResponse.json();
        const product = productData?.data;
        

        
        if (product) {
          dynamicSellerName = product.sellerName || dynamicSellerName;
          
          if (userState && userDistrict && product.deliveryCharges && Array.isArray(product.deliveryCharges)) {
            const matchedCharge = product.deliveryCharges.find(
              (dc: any) => {
                const divisionMatch = dc.division?.toLowerCase() === userState.toLowerCase();
                const districtMatch = dc.district?.toLowerCase() === userDistrict.toLowerCase();
                return divisionMatch && districtMatch;
              }
            );
            
            if (matchedCharge && typeof matchedCharge.charge === 'number') {
              dynamicShippingCharge = matchedCharge.charge;

            } else if (typeof product.defaultDeliveryCharge === 'number' && product.defaultDeliveryCharge > 0) {
              dynamicShippingCharge = product.defaultDeliveryCharge;

            } else {

            }
          } else if (typeof product.defaultDeliveryCharge === 'number' && product.defaultDeliveryCharge > 0) {
            dynamicShippingCharge = product.defaultDeliveryCharge;

          } else {

          }
        } else {

        }
      } else {

      }
    } catch (error) {

    }
    

    
    if (userPincode && userPincode.length === 6) {

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const authResponse = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: process.env.SHIPROCKET_EMAIL,
            password: process.env.SHIPROCKET_PASSWORD
          }),
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (authResponse.ok) {
          const authData = await authResponse.json();
          const token = authData.token;
          
          const apiWeight = Math.max(totalWeight, 0.5);
          const serviceController = new AbortController();
          const serviceTimeoutId = setTimeout(() => serviceController.abort(), 2000);
          
          const serviceResponse = await fetch(
            `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=110001&delivery_postcode=${userPincode}&weight=${apiWeight}&cod=1`,
            { 
              headers: { 'Authorization': `Bearer ${token}` },
              signal: serviceController.signal
            }
          );
          
          clearTimeout(serviceTimeoutId);
          
          if (serviceResponse.ok) {
            const serviceData = await serviceResponse.json();
            const couriers = serviceData.data?.available_courier_companies || [];
            const fastest = couriers.sort((a: any, b: any) => parseInt(a.etd) - parseInt(b.etd))[0];
            
            if (fastest) {
              const shiprocketCharge = Number(fastest.rate || fastest.freight_charge || fastest.cod_charges) || 0;

              
              const shiprocketEstimate = {
                sellerEmail: sellerEmail,
                sellerName: dynamicSellerName,
                items: totalItems,
                estimatedDays: `${fastest.etd} days`,
                courierName: fastest.courier_name,
                totalWeight: totalWeight,
                shippingCharge: shiprocketCharge
              };
              
              console.log('🚚 Pushing Shiprocket estimate:', shiprocketEstimate);
              deliveryEstimates.push(shiprocketEstimate);
              continue;
            }
          }
        }
      } catch (error) {
        console.error('Shiprocket error:', error);
      }
    } else {
      console.log('🚚 No valid pincode provided - cannot calculate delivery');
    }
    
    const sellerItemsTotal = sellerItems.reduce((sum, item: any) => sum + (item.price || 0) * item.quantity, 0);
    const finalShippingCharge = dynamicShippingCharge > 0 
      ? dynamicShippingCharge 
      : (sellerItemsTotal > 0 && sellerItemsTotal < FREE_SHIPPING_THRESHOLD ? FLAT_SHIPPING_FEE : 0);

    deliveryEstimates.push({
      sellerEmail: sellerEmail,
      sellerName: dynamicSellerName,
      items: totalItems,
      estimatedDays: '2-4 days',
      courierName: 'Standard Delivery',
      totalWeight: totalWeight,
      shippingCharge: finalShippingCharge
    });
  }

  console.log(`✅ Returning ${deliveryEstimates.length} delivery estimates`);
  return NextResponse.json({
    success: true,
    data: { success: true, deliveryEstimates }
  });
  
  } catch (error) {
    console.error('❌ API Error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}