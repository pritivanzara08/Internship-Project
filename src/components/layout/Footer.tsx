import { useStoreSettings } from "@/context/StoreSettingsContext";
import Link from "next/link";
import React from "react";
import { FaFacebook, FaInstagram, FaWhatsapp, FaYoutube } from "react-icons/fa";
import styles from "./Footer.module.css";

const pages = [
  ["Home", "/"],
  ["Products", "/products"],
  ["Gallery", "/gallery"],
  ["Reviews", "/testimonials"],
  ["About us", "/about-us"],
  ["Contact us", "/contact-us"],
];

const Footer: React.FC = () => {
  const { settings } = useStoreSettings();
  const waDigits = settings.whatsappNumber.replace(/\D/g, "") || "919054344963";
  const email = settings.supportEmail || "giftarticle00@gmail.com";
  const phone = settings.supportPhone || "+91 90543 44963";
  const phoneHref = phone.replace(/[^\d+]/g, "");
  const instagram = settings.instagramUrl || "https://www.instagram.com/_gift_article/";

  const socials = [
    { name: "Facebook", href: "https://www.facebook.com", Icon: FaFacebook },
    { name: "WhatsApp", href: `https://wa.me/${waDigits}`, Icon: FaWhatsapp },
    { name: "Instagram", href: instagram, Icon: FaInstagram },
    { name: "YouTube", href: "https://www.youtube.com/@giftarticle2324", Icon: FaYoutube },
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div>
          <p className={styles.brand}>{settings.siteName}</p>
          <p>{settings.tagline || "Gifts made by hand, customised to order and delivered across India."}</p>
          {settings.studioAddress && <p>{settings.studioAddress}</p>}
        </div>

        <nav aria-label="Footer">
          <h2 className={styles.title}>Explore</h2>
          <ul className={styles.links}>
            {pages.map(([label, href]) => (
              <li key={href}><Link href={href}>{label}</Link></li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={styles.title}>Get in touch</h2>
          <p><a href={`tel:${phoneHref}`}>{phone}</a></p>
          <p><a href={`mailto:${email}`}>{email}</a></p>
          <div className={styles.socials}>
            {socials.map(({ name, href, Icon }) => (
              <a key={name} href={href} aria-label={name} title={name} target="_blank" rel="noopener noreferrer">
                <Icon aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </div>

      <p className={styles.copy}>
        © {new Date().getFullYear()} {settings.siteName}. All rights reserved. Designed by Priti Vanzara.
      </p>
    </footer>
  );
};

export default Footer;