import React, { useState } from 'react';
import { Search, Bell, User, LogOut, ChevronDown, ShoppingCart } from 'lucide-react';
import { useShopifyAuth } from '../hooks/useShopifyAuth';

interface HeaderProps {
  onAuthClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onAuthClick }) => {
  const { isAuthenticated, customer, logout } = useShopifyAuth();
  const [isMensHealthOpen, setIsMensHealthOpen] = useState(false);
  const [isWomensHealthOpen, setIsWomensHealthOpen] = useState(false);
  const [isMentalHealthOpen, setIsMentalHealthOpen] = useState(false);

  const handleAuthAction = () => {
    if (isAuthenticated) {
      logout();
    } else {
      onAuthClick();
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      {/* Top bar */}
      <div className="bg-gradient-to-r from-blue-400 to-blue-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-10">
            <div className="flex items-center text-white text-sm">
              <span>Professional Healthcare Scheduling</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <img 
                src="/WhatsApp_Image_2025-02-11_at_13.48.31.png" 
                alt="SXRX Healthcare" 
                className="h-10 w-auto"
              />
            </div>
          </div>

          <nav className="hidden md:flex space-x-1">
              <div className="relative">
                <button 
                  className="bg-pink-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-pink-600 transition-colors flex items-center space-x-1"
                  onMouseEnter={() => setIsWomensHealthOpen(true)}
                  onMouseLeave={() => setIsWomensHealthOpen(false)}
                >
                  <span>Women's Health</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                {isWomensHealthOpen && (
                  <div 
                    className="absolute top-full left-0 mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50"
                    onMouseEnter={() => setIsWomensHealthOpen(true)}
                    onMouseLeave={() => setIsWomensHealthOpen(false)}
                  >
                    <div className="py-2">
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Birth Control</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Topical/Sublingual Testosterone</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Ease Menopause</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Menstrual Health</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Sexual Desire</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Skincare</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Revitalize your Hair</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Weightloss</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Supplements</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">QuitTaks</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Request a general consultation to discuss your optimal health solutions</a>
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <button 
                  className="bg-blue-400 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors flex items-center space-x-1"
                  onMouseEnter={() => setIsMensHealthOpen(true)}
                  onMouseLeave={() => setIsMensHealthOpen(false)}
                >
                  <span>Men's Health</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                {isMensHealthOpen && (
                  <div 
                    className="absolute top-full left-0 mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50"
                    onMouseEnter={() => setIsMensHealthOpen(true)}
                    onMouseLeave={() => setIsMensHealthOpen(false)}
                  >
                    <div className="py-2">
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Sexual Performance Enhancement: Power Performance Pack (Oral)</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Sexual Performance Enhancement: Power Performance Pack (Nasal Spray)</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Premature Ejaculation Solutions</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">PREP</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">DoxyPrep</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Testosterone Replacement Therapy (TRT)</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Harmony Health Formula</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Skincare: Ultimate Radiance Complex</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Skincare: Shield & Protect Antioxidant Sunscreen</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Skincare: Renewal Glycolic Exfoliating Lotion</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Thinning Hair Solutions/Prevention</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Weightloss</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">supplements</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Request a general consultation to discuss your optimal health solutions</a>
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <button 
                  className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 transition-colors flex items-center space-x-1"
                  onMouseEnter={() => setIsMentalHealthOpen(true)}
                  onMouseLeave={() => setIsMentalHealthOpen(false)}
                >
                  <span>Mental Health</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                {isMentalHealthOpen && (
                  <div 
                    className="absolute top-full left-0 mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50"
                    onMouseEnter={() => setIsMentalHealthOpen(true)}
                    onMouseLeave={() => setIsMentalHealthOpen(false)}
                  >
                    <div className="py-2">
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Ketamine Therapy</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Adderall</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Xanax</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Lexapro/Zoloft</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">LDN (Low Dose Naltrexone)</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">NAD+ Nasal Sprays</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Glutathione</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Wellbutrin</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Mirtazapine</a>
                      <a href="#" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Request a general consultation to discuss your optimal health solutions</a>
                    </div>
                  </div>
                )}
              </div>
            </nav>

          <div className="flex items-center space-x-4">
          </div>

          {isAuthenticated && customer && (
            <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
              <User className="w-4 h-4" />
              <span>Welcome, {customer.firstName}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;