import React from "react";
import Navbar from "./Navbar";
import FixedHeaderStack from "./FixedHeaderStack";

const Header = () => {
  return (
    <>
    <FixedHeaderStack>
      <Navbar />
    </FixedHeaderStack>
    </>
  );
};

export default Header;
