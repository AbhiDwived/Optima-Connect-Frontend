if (typeof global.bannerStore === 'undefined') {
  global.bannerStore = [];
}

export const getBanners = (type?: string) => {
  if (type) {
    return global.bannerStore.filter((b: any) => b.type === type);
  }
  return global.bannerStore;
};

export const addBanner = (banner: any) => {
  banner._id = Date.now().toString();
  banner.clickCount = 0;
  banner.impressionCount = 0;
  global.bannerStore.push(banner);
};

export const updateBanner = (id: string, updates: any) => {
  const index = global.bannerStore.findIndex((b: any) => b._id === id);
  if (index !== -1) {
    global.bannerStore[index] = { ...global.bannerStore[index], ...updates };
  }
};

export const deleteBanner = (id: string) => {
  global.bannerStore = global.bannerStore.filter((b: any) => b._id !== id);
};

export const toggleBanner = (id: string) => {
  const banner = global.bannerStore.find((b: any) => b._id === id);
  if (banner) {
    banner.isActive = !banner.isActive;
  }
};

export const getActiveBanner = (type?: string) => {
  const banners = type ? getBanners(type) : global.bannerStore;
  return banners.find((b: any) => b.isActive) || null;
};

export const incrementClick = (id: string) => {
  const banner = global.bannerStore.find((b: any) => b._id === id);
  if (banner) {
    banner.clickCount = (banner.clickCount || 0) + 1;
  }
};

export const incrementImpression = (id: string) => {
  const banner = global.bannerStore.find((b: any) => b._id === id);
  if (banner) {
    banner.impressionCount = (banner.impressionCount || 0) + 1;
  }
};