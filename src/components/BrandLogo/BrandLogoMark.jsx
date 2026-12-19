export const BrandLogoMark = ({ size = "md" }) => (
    <span
        className={`brand-logo-mark ${size === "sm" ? "brand-logo-mark-sm" : ""}`}
        aria-hidden="true"
    >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="10" width="3.5" height="10" rx="1.75" fill="#ffffff" />
            <rect x="10.25" y="4" width="3.5" height="16" rx="1.75" fill="#ffffff" />
            <rect
                x="16.5"
                y="7.5"
                width="3.5"
                height="12.5"
                rx="1.75"
                fill="#ffffff"
                fillOpacity="0.82"
            />
        </svg>
    </span>
);

export default BrandLogoMark;
