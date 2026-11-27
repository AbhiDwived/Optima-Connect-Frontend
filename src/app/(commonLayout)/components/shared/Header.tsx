import React from "react";
import Navbar from "./Navbar";
import FixedHeaderStack from "./FixedHeaderStack";
import AnnouncementBar from "../../../components/banners/AnnouncementBar";

const Header = () => {
  return (
    <>
    <FixedHeaderStack>
      <AnnouncementBar />
      <Navbar />
    </FixedHeaderStack>
    </>
  );
};

export default Header;
