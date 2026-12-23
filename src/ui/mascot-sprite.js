// Original mascot artwork as SVG symbols (flat colour, no outlines). Colours come from CSS variables so they follow the theme.
export const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="dino" viewBox="0 0 120 120">
      <path d="M22 80 Q2 84 6 62 Q22 70 36 68 Z" fill="var(--body)"/>
      <rect x="42" y="88" width="13" height="18" rx="6.5" fill="var(--body)"/>
      <rect x="70" y="88" width="13" height="18" rx="6.5" fill="var(--body)"/>
      <polygon points="38,52 45,32 54,50" fill="var(--accent)"/>
      <polygon points="52,48 61,26 70,48" fill="var(--accent)"/>
      <polygon points="66,50 75,32 82,54" fill="var(--accent)"/>
      <ellipse cx="60" cy="72" rx="34" ry="26" fill="var(--body)"/>
      <ellipse cx="62" cy="83" rx="22" ry="13" fill="var(--belly)"/>
      <circle cx="46" cy="64" r="4" fill="var(--accent)" opacity=".55"/>
      <circle cx="58" cy="58" r="3" fill="var(--accent)" opacity=".55"/>
      <circle cx="88" cy="50" r="20" fill="var(--body)"/>
      <circle cx="95" cy="46" r="5.5" fill="#fff"/><circle cx="96.5" cy="46" r="2.8" fill="var(--dark)"/>
      <circle cx="97.5" cy="45" r="1" fill="#fff"/>
      <path d="M90 58 Q98 64 105 57" stroke="var(--dark)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="83" cy="58" r="4" fill="var(--accent)" opacity=".35"/>
    </symbol>
    <symbol id="fox" viewBox="0 0 120 120">
      <path d="M92 96 Q124 90 114 58 Q102 76 86 84 Z" fill="var(--accent)"/>
      <path d="M114 58 Q112 70 106 74 Q112 82 118 70 Z" fill="var(--belly)"/>
      <ellipse cx="58" cy="90" rx="27" ry="22" fill="var(--body)"/>
      <ellipse cx="58" cy="96" rx="14" ry="14" fill="var(--belly)"/>
      <polygon points="28,44 34,10 58,30" fill="var(--body)"/>
      <polygon points="92,44 86,10 62,30" fill="var(--body)"/>
      <polygon points="35,36 37,20 48,30" fill="var(--dark)" opacity=".75"/>
      <polygon points="85,36 83,20 72,30" fill="var(--dark)" opacity=".75"/>
      <ellipse cx="60" cy="54" rx="33" ry="27" fill="var(--body)"/>
      <path d="M27 60 Q44 80 60 72 Q76 80 93 60 Q76 56 60 62 Q44 56 27 60 Z" fill="var(--belly)"/>
      <circle cx="46" cy="51" r="5" fill="var(--dark)"/><circle cx="74" cy="51" r="5" fill="var(--dark)"/>
      <circle cx="47.5" cy="49.5" r="1.7" fill="#fff"/><circle cx="75.5" cy="49.5" r="1.7" fill="#fff"/>
      <ellipse cx="60" cy="66" rx="4.5" ry="3.4" fill="var(--dark)"/>
      <path d="M54 72 Q60 77 66 72" stroke="var(--dark)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </symbol>
    <symbol id="owl" viewBox="0 0 120 120">
      <rect x="44" y="104" width="10" height="9" rx="4" fill="var(--accent)"/><rect x="66" y="104" width="10" height="9" rx="4" fill="var(--accent)"/>
      <polygon points="30,40 26,12 52,30" fill="var(--body)"/>
      <polygon points="90,40 94,12 68,30" fill="var(--body)"/>
      <ellipse cx="60" cy="68" rx="35" ry="40" fill="var(--body)"/>
      <ellipse cx="60" cy="80" rx="22" ry="27" fill="var(--belly)"/>
      <path d="M48 76 q4 4 8 0 M64 76 q4 4 8 0 M52 90 q4 4 8 0 M60 90 q4 4 8 0" stroke="var(--accent)" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>
      <ellipse cx="26" cy="72" rx="9" ry="23" fill="var(--accent)" transform="rotate(8 26 72)"/>
      <ellipse cx="94" cy="72" rx="9" ry="23" fill="var(--accent)" transform="rotate(-8 94 72)"/>
      <circle cx="46" cy="48" r="15" fill="var(--belly)"/><circle cx="74" cy="48" r="15" fill="var(--belly)"/>
      <circle cx="46" cy="49" r="7.5" fill="var(--dark)"/><circle cx="74" cy="49" r="7.5" fill="var(--dark)"/>
      <circle cx="49" cy="46" r="2.4" fill="#fff"/><circle cx="77" cy="46" r="2.4" fill="#fff"/>
      <polygon points="54,58 66,58 60,70" fill="var(--accent)"/>
    </symbol>
    <symbol id="ele" viewBox="0 0 120 120">
      <rect x="38" y="92" width="17" height="19" rx="8" fill="var(--body)"/>
      <rect x="66" y="92" width="17" height="19" rx="8" fill="var(--body)"/>
      <path d="M92 84 Q106 88 104 100 Q96 96 90 92 Z" fill="var(--body)"/>
      <ellipse cx="60" cy="80" rx="35" ry="26" fill="var(--body)"/>
      <ellipse cx="60" cy="90" rx="20" ry="12" fill="var(--belly)" opacity=".75"/>
      <circle cx="24" cy="50" r="22" fill="var(--body)"/><circle cx="96" cy="50" r="22" fill="var(--body)"/>
      <circle cx="26" cy="52" r="13" fill="var(--accent)" opacity=".6"/><circle cx="94" cy="52" r="13" fill="var(--accent)" opacity=".6"/>
      <circle cx="60" cy="50" r="28" fill="var(--body)"/>
      <path d="M50 62 Q47 90 64 97 Q75 100 75 91 Q67 89 67 79 Q69 68 70 62 Z" fill="var(--body)"/>
      <path d="M52 76 q8 3 14 0 M53 84 q8 3 13 0" stroke="var(--dark)" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".35"/>
      <circle cx="49" cy="45" r="4.8" fill="var(--dark)"/><circle cx="71" cy="45" r="4.8" fill="var(--dark)"/>
      <circle cx="50.4" cy="43.6" r="1.7" fill="#fff"/><circle cx="72.4" cy="43.6" r="1.7" fill="#fff"/>
      <circle cx="42" cy="58" r="5" fill="var(--accent)" opacity=".4"/><circle cx="78" cy="58" r="5" fill="var(--accent)" opacity=".4"/>
    </symbol>
    <symbol id="lion" viewBox="0 0 120 120">
      <path d="M90 100 Q118 98 112 70" stroke="var(--body)" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="112" cy="68" r="7" fill="var(--accent)"/>
      <rect x="40" y="100" width="14" height="12" rx="6" fill="var(--body)"/><rect x="66" y="100" width="14" height="12" rx="6" fill="var(--body)"/>
      <ellipse cx="60" cy="90" rx="26" ry="22" fill="var(--body)"/>
      <ellipse cx="60" cy="97" rx="14" ry="12" fill="var(--belly)"/>
      <g fill="var(--accent)"><circle cx="60" cy="52" r="38"/>
        <circle cx="26" cy="46" r="12"/><circle cx="94" cy="46" r="12"/><circle cx="30" cy="72" r="12"/><circle cx="90" cy="72" r="12"/>
        <circle cx="38" cy="22" r="12"/><circle cx="82" cy="22" r="12"/><circle cx="60" cy="14" r="12"/></g>
      <circle cx="35" cy="30" r="9" fill="var(--body)"/><circle cx="85" cy="30" r="9" fill="var(--body)"/>
      <circle cx="35" cy="30" r="4" fill="var(--belly)"/><circle cx="85" cy="30" r="4" fill="var(--belly)"/>
      <circle cx="60" cy="55" r="27" fill="var(--body)"/>
      <ellipse cx="60" cy="66" rx="15" ry="11" fill="var(--belly)"/>
      <path d="M54 59 L66 59 L60 67 Z" fill="var(--dark)"/>
      <path d="M60 67 Q56 73 51 71 M60 67 Q64 73 69 71" stroke="var(--dark)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="48" cy="51" r="4.8" fill="var(--dark)"/><circle cx="72" cy="51" r="4.8" fill="var(--dark)"/>
      <circle cx="49.4" cy="49.6" r="1.7" fill="#fff"/><circle cx="73.4" cy="49.6" r="1.7" fill="#fff"/>
    </symbol>
    <symbol id="spark" viewBox="0 0 20 20"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill="currentColor"/></symbol>
</defs></svg>`;
