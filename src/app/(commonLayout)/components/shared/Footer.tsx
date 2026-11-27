import Link from "next/link";
import FooterClientLinks from "./FooterClientLinks";

const FooterSSR = () => {
  return (
    <footer className="bg-[#0A3D62] text-white pt-6 sm:pt-8 pb-3 sm:pb-4 z-50 mt-4">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 sm:gap-8">
          <div className="lg:col-span-1">
            <Link href="/" className="inline-block bg-white rounded-lg px-3 py-2" aria-label="Optima Connect home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Optima Connect" width={200} height={64} className="h-12 w-auto" />
            </Link>
            <p className="text-white font-semibold text-sm mt-2 tracking-wide">OPTIMA CONNECT PVT. LTD.</p>
            <div className="text-xs sm:text-sm text-gray-200 leading-relaxed mt-2 space-y-1">
              <p>CIN : U47912UP2023PTC193933</p>
              <p className="font-semibold text-white">GSTIN : 09AAECO2485N1ZU</p>
              <p className="pt-1">
                Plot no. 11, Kharsa No. 921,<br />
                New Karhera Colony,<br />
                Mohan Nagar, Ghaziabad,<br />
                U.P - 201007
              </p>
            </div>
          </div>

          <FooterClientLinks />
        </div>

        {/* Anti-Fraud / Official B2B Advisory Strip */}
        <div className="mt-6 rounded-lg bg-[#082D49] border border-blue-400/30 p-3 sm:p-4 text-xs text-blue-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <span className="text-base shrink-0">🛡️</span>
            <div>
              <p className="font-semibold text-white">Buyer Protection & Official Payment Advisory:</p>
              <p className="text-gray-300 mt-0.5 leading-relaxed">
                Official invoices & communication are issued exclusively from <span className="text-white font-medium" dangerouslySetInnerHTML={{ __html: "<!--email_off-->@optimaconnect.in<!--email_on-->" }} /> and verified number <span className="text-white font-medium">+91 9818230418</span>. We never ask for OTP, passwords, or UPI PINs.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center px-2.5 py-1 rounded bg-green-500/20 text-green-300 text-[11px] font-medium border border-green-500/30">
            ✓ Verified B2B Store
          </span>
        </div>

        <div className="mt-4 border-t border-white/20 pt-3 text-center text-xs text-gray-300">
          <p>
            &copy; {new Date().getFullYear()} Optima Connect. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default FooterSSR;

