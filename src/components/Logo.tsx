// Oracle-bone form of 走 (a running figure swinging its arms), traced from the Shang
// oracle-bone inscription 甲2810 as shown in the Chinese Character Wiki (dong-chinese.com).
export const ZOU_PATHS = [
  'M155 35C154 70 152 110 152 140C152 165 153 185 153 195',
  'M73 78C74 98 78 112 95 121C112 130 135 133 152 135',
  'M152 135C175 131 198 125 212 126C228 130 234 146 236 168C237 185 238 198 238 208',
  'M153 195C147 220 134 255 124 285',
  'M154 200C165 218 182 240 198 256',
];

export function ZouGlyph({ className, strokeWidth = 20 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="25 30 260 260" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ZOU_PATHS.map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

export function LogoMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`${className} rounded-[10px] bg-cobalt text-white flex items-center justify-center shrink-0`}>
      <ZouGlyph className="w-[78%] h-[78%]" />
    </span>
  );
}
