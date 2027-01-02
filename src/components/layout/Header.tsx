import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useRef, useState } from "react";
// import "@/components/layout/Header.css";
import { useAuth } from "@/context/AuthContext";
import { useStoreSettings } from "@/context/StoreSettingsContext";
import { CART_UPDATED_EVENT, getCartCount } from "@/lib/cart";
import {
  FaEnvelope,
  FaFacebook,
  FaInstagram,
  FaMapMarkedAlt,
  FaPhone,
  FaShoppingCart,
  FaUser,
  FaWhatsapp,
  FaYoutube
} from "react-icons/fa";
import SearchBar from "../common/SearchBar";

const Header: React.FC = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { settings } = useStoreSettings();

  const waDigits = settings.whatsappNumber.replace(/\D/g, "") || "919054344963";
  const supportPhone = settings.supportPhone || "+91-9054344963";
  const supportEmail = settings.supportEmail || "giftarticle00@gmail.com";
  const instagramUrl = settings.instagramUrl || "https://www.instagram.com/_gift_article/";

  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const toggleUserMenu = () => setUserMenuOpen((s) => !s);

  // Live cart item badge across tabs and pages
  useEffect(() => {
    const syncCount = () => setCartCount(getCartCount());
    syncCount();
    window.addEventListener(CART_UPDATED_EVENT, syncCount);
    window.addEventListener("storage", syncCount);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCount);
      window.removeEventListener("storage", syncCount);
    };
  }, []);

  // Close menus on route navigation
  useEffect(() => {
    const closeMenus = () => {
      setMenuOpen(false);
      setUserMenuOpen(false);
    };
    router.events.on("routeChangeStart", closeMenus);
    return () => router.events.off("routeChangeStart", closeMenus);
  }, [router.events]);

  //close user menu on outside click
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  //fetch user location
  const [location, setLocation] = useState("Fetching location...");
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            );
            const data = await response.json();
            if (data.address) {
              const city =
                data.address.city ||
                data.address.town ||
                data.address.village ||
                "";
              const state = data.address.state || "";
              setLocation(city && state ? `${city}, ${state}` : city || state);
            } else {
              setLocation("Location not found");
            }
          } catch (error) {
            setLocation("Error fetching location");
          }
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            setLocation("Location permission denied");
          } else {
            setLocation("Unable to fetch location");
          }
        },
      );
    } else {
      setLocation("Geolocation not supported");
    }
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const guestLinks = [
    ["Login / Register", "/login"],
    ["Contact Us", "/contact-us"],
  ];
  const customerLinks = [
    ["My Account", "/my-account"],
    ["My Orders", "/my-orders"],
    ["Contact Us", "/contact-us"],
  ];
  const adminLinks = [
    ["Dashboard", "/admin/dashboard"],
    ["Manage Products", "/admin/products"],
    ["Manage Categories", "/admin/categories"],
    ["Manage Orders", "/admin/orders"],
    ["Settings", "/admin/settings"],
  ];
  const links = !user ? guestLinks : user.role === "admin" ? adminLinks : customerLinks;

  return (
    <header className="header">
      <div className="header-top">
        <div className="header-top-left">
          <a
            className="youtube-link"
            href="https://www.youtube.com/@giftarticle2324"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaYoutube className="social-icon-youtube" />
          </a>
          <a
            className="facebook-link"
            href="https://www.facebook.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaFacebook className="social-icon-facebook" />
          </a>
          <a
            className="whatsapp-link"
            href={`https://wa.me/${waDigits}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaWhatsapp className="social-icon-whatsapp" />
          </a>
          <a
            className="instagram-link"
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaInstagram className="social-icon-instagram" />
          </a>
          <div className="icon-text">
            <FaPhone className="icon" />
            {supportPhone}
          </div>
          <a href={`mailto:${supportEmail}`} className="icon-text">
            <FaEnvelope className="icon" /> {supportEmail}
          </a>
        </div>
        <div className="header-top-right">
          <div className="icon-text">
            <FaMapMarkedAlt className="icon" /> {location}
          </div>

          <div className="user-dropdown-wrapper" ref={userMenuRef}>
            <button className="user-toggle" onClick={toggleUserMenu}>
              <FaUser className="icon" />
              {user ? user.name || user.email : "Hello Guest"}
              <span className="caret"> ▼</span>
            </button>
            <div className={`user-dropdown ${userMenuOpen ? "open" : ""}`}>
              {user && (
                <div className="dropdown-item user-greeting">
                  {user.role === "admin" ? "Admin: " : "Hi, "}{user.name || user.email}
                </div>
              )}
              {links.map(([label, href]) => (
                <Link key={href} href={href} className="dropdown-item" onClick={() => setUserMenuOpen(false)}>
                  {label}
                </Link>
              ))}
              {user && (
                <button className="dropdown-item logout" onClick={handleLogout}>Logout</button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="header-container">
        <div className="header-left">
          <button className="mobile-menu-button" onClick={toggleMenu}>
            ☰
          </button>
          {/* Logo Section */}
          <Link href="/">
            <div className="header-logo-section">
              <img src="/images/logo.png" alt="Logo" className="header-logo" />
              <span className="header-title">{settings.siteName}</span>
            </div>
          </Link>
        </div>
        {/* Dropdown Nav */}
        <nav className={`header-nav ${menuOpen ? "open" : ""}`}>
          <ul className="nav-menu">
            <li className="nav-item">
              <Link href="/">Home</Link>
            </li>
            <li className="nav-item">
              <Link href="/categories">Products</Link>
            </li>
            <li className="nav-item">
              <Link href="/testimonials">Reviews</Link>
            </li>
            <li className="nav-item">
              <Link href="/about-us">About Us</Link>
            </li>
            <li className="nav-item">
              <Link href="/gallery">Gallery</Link>
            </li>
            <li className="nav-item">
              <Link href="/inquiry-form">Any Inquiry?</Link>
            </li>
          </ul>
        </nav>
        {/* Search Bar */}
        <div className="header-right">
          <SearchBar placeholder="Search For Gifts....." />
          {/* Login & Cart */}
          <Link
            href="/cart"
            className="icon-link sf-cart-icon-link"
            aria-label={cartCount > 0 ? `Shopping cart, ${cartCount} items` : "Shopping cart"}
          >
            <FaShoppingCart className="icon" />
            {cartCount > 0 && (
              <span className="sf-cart-badge" aria-hidden="true">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
