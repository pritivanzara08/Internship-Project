import { useRouter } from "next/router";
import { FaWhatsapp } from "react-icons/fa";

const WHATSAPP_NUMBER = "919054344963";

export default function WhatsAppFloat() {
    const router = useRouter();
    const { pathname } = router;

    const isRaised = pathname === "/product/[id]" || pathname === "/cart";
    const pageHint =
        pathname === "/cart"
            ? "help with my cart"
            : pathname === "/checkout"
                ? "help completing my order"
                : pathname === "/my-orders"
                    ? "an update on my order"
                    : "help choosing or customizing a gift";

    const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `Hi Gift Article! I need ${pageHint}.`,
    )}`;

    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with Gift Article on WhatsApp"
            title="Chat on WhatsApp"
            className={`sf-wa-float${isRaised ? " sf-wa-float--raised" : ""}`}
        >
            <FaWhatsapp aria-hidden="true" className="sf-wa-float-icon" />
            <span className="sf-wa-float-label">Need help?</span>
        </a>
    );
}
