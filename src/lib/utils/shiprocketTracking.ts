import { formatDateTime } from "./date";
export interface ShiprocketTrackingResponse {
  tracking_data: {
    track_status: number;
    shipment_status: string;
    shipment_track: Array<{
      id: number;
      awb_code: string;
      courier_company_id: number;
      shipment_id: number;
      order_id: string;
      pickup_date: string;
      delivered_date: string | null;
      weight: string;
      packages: number;
      current_status: string;
      delivered_to: string;
      destination: string;
      consignee_name: string;
      origin: string;
      courier_agent_details: string | null;
      edd: string;
    }>;
    shipment_track_activities: Array<{
      date: string;
      status: string;
      activity: string;
      location: string;
      'sr-status': number;
      'sr-status-label': string;
    }>;
  };
}

export const formatTrackingData = (response: ShiprocketTrackingResponse) => {
  const trackData = response?.tracking_data;
  const shipmentInfo = trackData?.shipment_track?.[0];

  if (!shipmentInfo) {
    return null;
  }

  return {
    awbNumber: shipmentInfo.awb_code,
    courierName: `Courier ID: ${shipmentInfo.courier_company_id}`,
    currentStatus: shipmentInfo.current_status,
    estimatedDelivery: shipmentInfo.edd,
    events: (trackData.shipment_track_activities || []).map(activity => ({
      date: formatDateTime(activity.date),
      status: activity['sr-status-label'],
      location: activity.location,
      description: activity.activity,
    })).reverse(), 
  };
};

export const getTrackingStatusColor = (status: string): string => {
  const statusLower = status.toLowerCase();
  
  if (statusLower.includes('delivered')) return 'bg-green-500';
  if (statusLower.includes('out for delivery')) return 'bg-blue-500';
  if (statusLower.includes('in transit')) return 'bg-yellow-500';
  if (statusLower.includes('picked')) return 'bg-purple-500';
  if (statusLower.includes('dispatched')) return 'bg-orange-500';
  
  return 'bg-gray-500';
};