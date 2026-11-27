"use client";

import React from "react";
import { BannerManager, BannerType } from "./index";

const GlobalBanners: React.FC = () => {
  return (
    <>
      <BannerManager type={BannerType.ANNOUNCEMENT_BAR} />
      
      <BannerManager type={BannerType.POPUP} />
      
      <BannerManager type={BannerType.FOOTER} />
    </>
  );
};

export default GlobalBanners;