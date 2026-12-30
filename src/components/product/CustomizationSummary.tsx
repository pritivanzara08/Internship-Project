import {
    getCustomizationLabelMap,
    isImageValue,
    normalizeCustomizationData,
} from "@/lib/customization";
import type { CustomizationData, CustomizationOption } from "@/types/customization";

interface CustomizationSummaryProps {
    options?: CustomizationOption[] | null;
    data?: CustomizationData | null;
    compact?: boolean;
}

export default function CustomizationSummary({
    options,
    data,
    compact = false,
}: CustomizationSummaryProps) {
    const clean = normalizeCustomizationData(data);
    const entries = Object.entries(clean);
    if (entries.length === 0) return null;

    const labelMap = getCustomizationLabelMap(options);

    return (
        <div className={`cust-summary${compact ? " cust-summary--compact" : ""}`}>
            {entries.map(([optionId, value]) => {
                const meta = labelMap[optionId];
                const label = meta?.label ?? optionId.replace(/[_-]+/g, " ");
                const showAsImage = meta?.type === "image" || isImageValue(value);

                return (
                    <div className="cust-summary-row" key={optionId}>
                        <span className="cust-summary-label">{label}:</span>
                        {showAsImage ? (
                            <a
                                href={value}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cust-summary-image-link"
                            >
                                <img src={value} alt={label} className="cust-summary-thumb" />
                                <span>View photo</span>
                            </a>
                        ) : (
                            <span className="cust-summary-value">{value}</span>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
