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

const socials = [
  { name: "Facebook", href: "https://www.facebook.com", Icon: FaFacebook },
  { name: "WhatsApp", href: "https://wa.me/message/V54FWAK6EAIHK1", Icon: FaWhatsapp },
  { name: "Instagram", href: "https://www.instagram.com/_gift_article/", Icon: FaInstagram },
  { name: "YouTube", href: "https://www.youtube.com/@giftarticle2324", Icon: FaYoutube },
];

const Footer: React.FC = () => (
  <footer className={styles.footer}>
    <div className={styles.inner}>
      <div>
        <p className={styles.brand}>Gift Article</p>
        <p>Gifts made by hand, customised to order and delivered across India.</p>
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
        <p><a href="tel:+919054344963">+91 90543 44963</a></p>
        <p><a href="mailto:giftarticle00@gmail.com">giftarticle00@gmail.com</a></p>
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
      © {new Date().getFullYear()} Gift Article. All rights reserved. Designed by Priti Vanzara.
    </p>
  </footer>
);

export default Footer;