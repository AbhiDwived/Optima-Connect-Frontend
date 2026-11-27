export interface Banner {
  _id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  buttonText?: string;
  buttonLink?: string;
  titleColor: string;
  subtitleColor?: string;
  isActive: boolean;
  type: BannerType;
  
  position?: 'left' | 'right' | 'top' | 'bottom' | 'center';
  size?: 'small' | 'medium' | 'large' | 'full';
  priority?: number;
  
  startDate?: string;
  endDate?: string;
  displayDuration?: number; 
  
  targetAudience?: 'new_visitors' | 'returning_customers' | 'cart_abandoners' | 'all';
  categoryId?: string;
  brandId?: string;
  brandSlug?: string;
  sellerId?: string;
  
  triggerType?: 'time_delay' | 'scroll_percentage' | 'exit_intent' | 'page_load';
  triggerValue?: number;
  
  dismissible?: boolean;
  autoHide?: boolean;
  
  gridPosition?: number;
  
  clickCount?: number;
  impressionCount?: number;
}

export enum BannerType {
  HOMEPAGE_HERO = 'homepage_hero',
  CATEGORY = 'category',
  BRAND = 'brand',
  SELLER_STORE = 'seller_store',
  PROMOTIONAL = 'promotional',
  SIDEBAR = 'sidebar',
  SMALL_GRID = 'small_grid',
  DEAL_OFFER = 'deal_offer',
  POPUP = 'popup',
  ANNOUNCEMENT_BAR = 'announcement_bar',
  PRODUCT_PAGE = 'product_page',
  CHECKOUT = 'checkout',
  APP_DOWNLOAD = 'app_download',
  FOOTER = 'footer',
  EMAIL_TEMPLATE = 'email_template',
  /** @deprecated Replaced by BRAND */
  SUBCATEGORY = 'subcategory'
}

export const BANNER_TYPE_LABELS: Record<BannerType, string> = {
  [BannerType.HOMEPAGE_HERO]: 'Homepage Hero',
  [BannerType.CATEGORY]: 'Category Banner',
  [BannerType.BRAND]: 'Brand Banner',
  [BannerType.SUBCATEGORY]: 'Subcategory Banner (Legacy)',
  [BannerType.SELLER_STORE]: 'Seller Store Banner',
  [BannerType.PROMOTIONAL]: 'Promotional Banner',
  [BannerType.SIDEBAR]: 'Sidebar Banner',
  [BannerType.SMALL_GRID]: 'Small Grid Banner',
  [BannerType.DEAL_OFFER]: 'Deal/Offer Banner',
  [BannerType.POPUP]: 'Popup Banner',
  [BannerType.ANNOUNCEMENT_BAR]: 'Announcement Bar',
  [BannerType.PRODUCT_PAGE]: 'Product Page Banner',
  [BannerType.CHECKOUT]: 'Checkout Banner',
  [BannerType.APP_DOWNLOAD]: 'App Download Banner',
  [BannerType.FOOTER]: 'Footer Banner',
  [BannerType.EMAIL_TEMPLATE]: 'Email Template Banner'
};

export interface BannerRequirement {
  required: string[];
  optional: string[];
  imageSize: string;
  description: string;
}

export const BANNER_REQUIREMENTS: Record<BannerType, BannerRequirement> = {
  [BannerType.HOMEPAGE_HERO]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'priority'],
    imageSize: '1920x600px (16:5 ratio)',
    description: 'Large hero banner for homepage with call-to-action'
  },
  [BannerType.CATEGORY]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'categoryId'],
    imageSize: '1200x300px (4:1 ratio)',
    description: 'Banner for specific category pages'
  },
  [BannerType.BRAND]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'brandId'],
    imageSize: '1200x300px (4:1 ratio)',
    description: 'Banner for specific brand pages'
  },
  [BannerType.SUBCATEGORY]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'size', 'categoryId', 'brandId'],
    imageSize: '800x200px (4:1 ratio)',
    description: 'Smaller banner for brand/subcategory pages'
  },
  [BannerType.SELLER_STORE]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'sellerId'],
    imageSize: '1000x250px (4:1 ratio)',
    description: 'Banner for seller store pages'
  },
  [BannerType.PROMOTIONAL]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'startDate', 'endDate', 'targetAudience'],
    imageSize: '1200x400px (3:1 ratio)',
    description: 'Time-limited promotional banners'
  },
  [BannerType.SIDEBAR]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'position', 'size'],
    imageSize: '300x400px (3:4 ratio)',
    description: 'Vertical banners for sidebar placement'
  },
  [BannerType.SMALL_GRID]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'gridPosition'],
    imageSize: '400x300px (4:3 ratio)',
    description: 'Small banners in grid layout'
  },
  [BannerType.DEAL_OFFER]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'startDate', 'endDate'],
    imageSize: '600x300px (2:1 ratio)',
    description: 'Deal and offer promotional banners'
  },
  [BannerType.POPUP]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'triggerType', 'triggerValue', 'targetAudience'],
    imageSize: '500x400px (5:4 ratio)',
    description: 'Modal popup banners with triggers'
  },
  [BannerType.ANNOUNCEMENT_BAR]: {
    required: [],
    optional: ['title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'dismissible', 'autoHide'],
    imageSize: 'Not required',
    description: 'Top notification bar for announcements'
  },
  [BannerType.PRODUCT_PAGE]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'position'],
    imageSize: '800x150px (16:3 ratio)',
    description: 'Banners within product pages'
  },
  [BannerType.CHECKOUT]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor'],
    imageSize: '600x100px (6:1 ratio)',
    description: 'Banners during checkout process'
  },
  [BannerType.APP_DOWNLOAD]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor', 'targetAudience'],
    imageSize: '400x200px (2:1 ratio)',
    description: 'Mobile app download promotion'
  },
  [BannerType.FOOTER]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor'],
    imageSize: '1000x200px (5:1 ratio)',
    description: 'Banner above footer section'
  },
  [BannerType.EMAIL_TEMPLATE]: {
    required: [],
    optional: ['imageUrl', 'title', 'subtitle', 'buttonText', 'buttonLink', 'titleColor', 'subtitleColor'],
    imageSize: '600x200px (3:1 ratio)',
    description: 'Banners for email templates'
  }
};