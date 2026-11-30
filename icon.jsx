// The Obelisk extension's icon in the activity bar: Obelisk's mark, the serif O in a ring (as its favicon), in the
// bar's own colour; a dot while the chosen website has new submissions (the count comes from main.mjs). The O is the
// first letter of Obelisk's wordmark (obelisk.svg), scaled into the ring.

// The O of the wordmark: about 133 × 145 units, centred on (74.1, -69).
const O = 'M 120.97 -121.66 C 127.06 -115.3 131.83 -107.63 135.27 -98.66 C 138.7 -89.68 140.42 -79.74 140.42 -68.84 C 140.42 -57.89 138.67 -47.95 135.17 -39 C 131.67 -30.05 126.8 -22.43 120.58 -16.14 C 114.55 -9.92 107.55 -5.12 99.58 -1.75 C 91.6 1.62 83.1 3.31 74.09 3.31 C 64.5 3.31 55.63 1.52 47.5 -2.08 C 39.36 -5.68 32.38 -10.69 26.55 -17.11 C 20.71 -23.4 16.12 -31.04 12.78 -40.02 C 9.45 -48.99 7.78 -58.6 7.78 -68.84 C 7.78 -80.06 9.53 -90.06 13.03 -98.84 C 16.53 -107.63 21.36 -115.24 27.52 -121.66 C 33.61 -128.01 40.69 -132.87 48.77 -136.23 C 56.84 -139.61 65.28 -141.3 74.09 -141.3 C 83.24 -141.3 91.86 -139.58 99.97 -136.14 C 108.07 -132.7 115.07 -127.88 120.97 -121.66 Z M 106.48 -23.83 C 110.11 -29.72 112.75 -36.4 114.41 -43.86 C 116.06 -51.32 116.89 -59.64 116.89 -68.84 C 116.89 -78.31 115.96 -87 114.11 -94.91 C 112.27 -102.82 109.56 -109.57 106 -115.14 C 102.43 -120.65 97.95 -124.94 92.56 -128.02 C 87.19 -131.1 81.03 -132.64 74.09 -132.64 C 66.32 -132.64 59.71 -130.85 54.27 -127.28 C 48.82 -123.72 44.38 -118.96 40.94 -113 C 37.7 -107.29 35.28 -100.61 33.69 -92.95 C 32.1 -85.3 31.31 -77.27 31.31 -68.84 C 31.31 -59.51 32.16 -51.08 33.84 -43.56 C 35.53 -36.04 38.19 -29.36 41.81 -23.53 C 45.31 -17.82 49.72 -13.36 55.03 -10.16 C 60.35 -6.95 66.71 -5.34 74.09 -5.34 C 81.03 -5.34 87.29 -6.96 92.86 -10.2 C 98.44 -13.45 102.98 -17.99 106.48 -23.83 Z M 106.48 -23.83 ';

export default function ObeliskIcon({ state, active, hover }) {
  return (
    <span className={`relative inline-flex ${active || hover ? 'text-foreground' : 'text-muted-foreground'}`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeWidth="1.5" />
        <path d={O} fill="currentColor" fillRule="evenodd" transform="translate(12 12) scale(0.08) translate(-74.1 69)" />
      </svg>
      {state?.fresh > 0 && <span className="absolute -top-px -right-0.5 size-[7px] rounded-full bg-primary" />}
    </span>
  );
}
