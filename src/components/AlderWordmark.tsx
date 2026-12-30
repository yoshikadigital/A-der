interface AlderWordmarkProps {
  variant?: 'solid' | 'lacquer';
  className?: string;
}

/**
 * Custom expressive calligraphic SVG wordmark for "A!der" closely modelled after
 * the Estrella Display Font reference: sweeping arched crossbars, sharp diagonal spurs,
 * tapered flared brush stems, and bulbous rounded stroke terminals.
 */
export function AlderWordmark({ variant = 'solid', className }: AlderWordmarkProps) {
  // Five distinct Estrella-inspired calligraphic strokes: A  !  d  e  r
  const glyphPaths = [
    // Sweeping capital A with extended flared left crossbar spur
    'M40 107 C45 81 55 46 69 20 C75 15 84 18 87 28 C91 53 94 79 98 102 C100 109 91 112 85 107 C82 95 79 79 77 67 C63 68 48 70 35 74 C24 77 14 78 9 72 C6 68 12 63 23 61 C42 58 64 55 86 52 C97 50 104 54 102 60 C100 65 92 65 86 65 C84 55 81 42 78 33 C69 52 59 80 54 106 C51 114 38 114 40 107 Z',
    // Bold flared calligraphic exclamation mark replacing the l
    'M138 14 C147 13 153 20 150 30 C145 48 139 66 134 80 C132 85 125 85 124 79 C125 63 127 44 128 26 C128 18 132 14 138 14 Z M124 94 C132 93 137 99 135 106 C133 113 124 115 119 110 C115 104 118 95 124 94 Z',
    // Dynamic curved d with sweeping right-hooked bulbous ascender
    'M192 52 C198 37 205 22 214 15 C222 10 232 15 230 26 C227 33 218 33 212 29 C207 45 203 68 205 93 C206 101 215 102 221 97 C225 93 229 99 224 105 C215 115 198 113 193 101 C184 111 168 115 157 107 C146 98 147 78 158 64 C168 52 182 48 192 52 Z M189 67 C179 62 167 69 164 81 C161 92 167 100 176 98 C185 96 190 85 191 74 C191 71 190 69 189 67 Z',
    // Open sweeping e with curved inner eye & upturned brush spur
    'M272 52 C290 52 301 64 297 78 C293 88 278 90 260 88 C261 98 272 102 284 99 C293 97 302 90 308 93 C313 96 310 104 301 108 C282 117 254 114 245 96 C237 78 249 52 272 52 Z M260 76 C270 77 280 76 284 71 C286 65 280 61 272 62 C265 63 261 69 260 76 Z',
    // Bold tapered r with forward-arching bulbous club shoulder
    'M329 53 C337 52 342 58 342 66 C351 54 366 48 380 53 C389 56 392 67 386 73 C380 79 371 76 367 70 C363 65 352 67 346 77 C341 85 339 95 339 104 C339 111 330 114 323 110 C318 106 320 96 321 85 C322 76 320 65 322 58 C323 55 325 53 329 53 Z',
  ];

  const specularHighlights = [
    'M65 30 C57 48 50 68 46 88',
    'M20 67 C38 63 58 60 76 58',
    'M138 24 C135 40 132 56 129 70',
    'M214 21 C208 38 205 60 205 84',
    'M158 84 C159 73 166 64 176 62',
    'M253 84 C252 72 259 61 271 59',
    'M332 64 C330 78 329 90 328 100',
  ];

  if (variant === 'lacquer') {
    return (
      <svg
        viewBox="0 0 404 128"
        className={className}
        overflow="visible"
        aria-hidden="true"
      >
        <g transform="rotate(-2.2 202 64)">
          {/* Deep obsidian drop relief shadow */}
          {glyphPaths.map((d, i) => (
            <path
              key={`sh-${i}`}
              d={d}
              fill="#050507"
              stroke="#050507"
              strokeWidth="10"
              strokeLinejoin="round"
              strokeLinecap="round"
              transform="translate(3, 5)"
              opacity="0.9"
            />
          ))}
          {/* Crisp pure white wet-ink outer rim */}
          {glyphPaths.map((d, i) => (
            <path
              key={`rim-${i}`}
              d={d}
              fill="#ffffff"
              stroke="#ffffff"
              strokeWidth="3.8"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {/* Jet black glossy ink core */}
          {glyphPaths.map((d, i) => (
            <path key={`core-${i}`} d={d} fill="#08080b" />
          ))}
          {/* Crisp wet lacquer highlights */}
          {specularHighlights.map((d, i) => (
            <path
              key={`sp-${i}`}
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.9"
            />
          ))}
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 404 128"
      className={className}
      overflow="visible"
      aria-hidden="true"
    >
      <g transform="rotate(-2.2 202 64)">
        {glyphPaths.map((d, i) => (
          <path key={i} d={d} fill="currentColor" />
        ))}
      </g>
    </svg>
  );
}
