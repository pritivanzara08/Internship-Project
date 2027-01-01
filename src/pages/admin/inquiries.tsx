import { AdminLayout } from "@/components/layout/AdminLayout";
import { adminOnly } from "@/lib/adminPage";
import { useEffect, useState } from "react";

interface Inquiry {
    id: string;
    fullName: string;
    email: string | null;
    mobile: string;
    occasion: string | null;
    message: string;
    createdAt: string;
}

function getWhatsAppDigits(mobile: string): string {
    const digits = mobile.replace(/\D/g, "");
    if (digits.length === 10) return `91${digits}`;
    return digits;
}

function formatMobile(mobile: string): string {
    const digits = mobile.replace(/\D/g, "");
    const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
    return `+91 ${ten}`;
}

function buildWhatsAppUrl(inquiry: Inquiry): string {
    const waNumber = getWhatsAppDigits(inquiry.mobile);
    const subject = inquiry.occasion ? ` regarding your ${inquiry.occasion} gift inquiry` : " regarding your gift inquiry";
    const text = `Hi ${inquiry.fullName}, thank you for contacting us${subject}! How can we help you today?`;
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

export default function AdminInquiriesPage() {
    const [inquiries, setInquiries] = useState<Inquiry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    useEffect(() => {
        const loadInquiries = async () => {
            setError("");
            try {
                const res = await fetch("/api/admin/inquiries");
                if (!res.ok) {
                    const data = await res.json().catch(() => ({}));
                    throw new Error(data.message ?? "Could not load inquiries.");
                }
                const data = await res.json();
                setInquiries(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Error fetching inquiries:", err);
                setError((err as Error).message || "Could not load inquiries.");
            } finally {
                setLoading(false);
            }
        };

        loadInquiries();
    }, []);

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this inquiry?")) return;
        setError("");
        const previous = inquiries;
        setInquiries((prev) => prev.filter((item) => item.id !== id));

        try {
            const res = await fetch(`/api/admin/inquiries?id=${encodeURIComponent(id)}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.message ?? "Could not delete inquiry.");
            }
        } catch (err) {
            setInquiries(previous);
            setError((err as Error).message || "Could not delete inquiry.");
        }
    };

    const query = search.trim().toLowerCase();
    const filtered = inquiries.filter((item) => {
        if (!query) return true;
        return [item.fullName, item.mobile, item.email, item.occasion, item.message].some((v) =>
            (v ?? "").toLowerCase().includes(query),
        );
    });

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentCount = inquiries.filter((i) => new Date(i.createdAt).getTime() >= sevenDaysAgo).length;

    return (
        <AdminLayout title="Inquiries">
            <div className="admin-header">
                <h2 className="beautiful-title">Customer Inquiries</h2>
                <span className="admin-count-label">
                    {filtered.length} of {inquiries.length} inquiries
                </span>
            </div>

            <div className="stat-cards">
                <div className="stat-card">
                    <span>Total Inquiries</span>
                    <strong>{inquiries.length}</strong>
                </div>
                <div className="stat-card">
                    <span>Last 7 Days</span>
                    <strong>{recentCount}</strong>
                </div>
            </div>

            {error && (
                <p className="admin-alert" role="alert">
                    {error}
                </p>
            )}

            <div className="table-tools">
                <input
                    aria-label="Search inquiries"
                    placeholder="Search name, mobile, email, occasion or message"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {loading ? (
                <p className="admin-empty">Loading inquiries...</p>
            ) : filtered.length === 0 ? (
                <p className="admin-empty">No inquiries found.</p>
            ) : (
                <div className="admin-table-wrap">
                    <table className="admin-table admin-inquiries-table">
                        <thead>
                            <tr>
                                <th>Customer</th>
                                <th>Contact</th>
                                <th>Occasion</th>
                                <th>Message</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((inquiry) => (
                                <tr key={inquiry.id}>
                                    <td className="inquiry-name-cell">{inquiry.fullName}</td>
                                    <td>
                                        <div>
                                            <a href={`tel:+${getWhatsAppDigits(inquiry.mobile)}`}>
                                                {formatMobile(inquiry.mobile)}
                                            </a>
                                        </div>
                                        {inquiry.email && (
                                            <div className="order-customer-phone">
                                                <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                                            </div>
                                        )}
                                    </td>
                                    <td>
                                        {inquiry.occasion ? (
                                            <span className="admin-badge admin-badge--occasion">{inquiry.occasion}</span>
                                        ) : (
                                            "—"
                                        )}
                                    </td>
                                    <td className="inquiry-message-cell">{inquiry.message}</td>
                                    <td className="inquiry-date-cell">
                                        {new Date(inquiry.createdAt).toLocaleDateString("en-IN")}
                                    </td>
                                    <td>
                                        <div className="order-actions">
                                            <a
                                                href={buildWhatsAppUrl(inquiry)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn-whatsapp-sm"
                                            >
                                                WhatsApp
                                            </a>
                                            <button
                                                type="button"
                                                className="btn-delete-sm"
                                                onClick={() => handleDelete(inquiry.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AdminLayout>
    );
}

export const getServerSideProps = adminOnly;
