# Each icon: inner SVG markup in a 64x64 box, drawn white on a cobalt rounded tile.
C = '#1F4FA8'
def waves(y, x0=12, n=7, w=6, h=2.2):
    return f'M{x0} {y}' + ''.join(f' q{w/2} {-h} {w} 0' for _ in range(n))
def rot(a, d): return f'<g transform="rotate({a} 32 32)"><path d="{d}"/></g>'
I = {}
I['beijing'] = '<path d="M32 10V14M23 22Q32 13 41 22ZM26 22V27M38 22V27M20 31Q32 23 44 31ZM24 31V36M40 31V36M17 40Q32 31 47 40ZM22 40V46M42 40V46M30 46V42H34V46M18 46H46M14 50H50"/>'
I['tianjin'] = ('<circle cx="32" cy="27" r="14"/><path d="M32 13V41M18 27H46M22.1 17.1L41.9 36.9M41.9 17.1L22.1 36.9M32 27L24 46M32 27L40 46M12 46H52"/>'
    + ''.join(f'<circle cx="{32+14*__import__("math").cos(a*0.7854):.1f}" cy="{27+14*__import__("math").sin(a*0.7854):.1f}" r="2" fill="#fff" stroke="none"/>' for a in range(8))
    + f'<path d="{waves(52,13)}"/>')
I['shanghai'] = '<path d="M32 6V13.5M30.6 20.3V26.5M33.4 20.3V26.5M27.5 39L21 52M36.5 39L43 52M32 40.5V52M14 52H50"/><circle cx="32" cy="17" r="3.3"/><circle cx="32" cy="33.5" r="7.2"/><path d="M25 33.5H39" stroke-width="1.4"/>'
I['chongqing'] = ('<rect x="20" y="12" width="24" height="40" rx="2"/><path d="M25 17H27M31 17H33M37 17H39M25 22H27M31 22H33M37 22H39M25 45H27M31 45H33M37 45H39M10 42H56M14 42V52M50 42V52"/>'
    + f'<rect x="7" y="27" width="50" height="11" rx="5.5" fill="{C}"/><path d="M14 31.5H18M22 31.5H26M30 31.5H34M38 31.5H42M46 31.5H50"/>')
I['hebei'] = '<path d="M7 45L21 37L32 41L40 34M48 34L57 31M7 51L21 43L32 47L40 40M48 40L57 37M40 42V22M48 42V22M38.5 22H49.5M40 22V18.5M44 22V18.5M48 22V18.5M42.5 31V27.5Q44 25.5 45.5 27.5V31M12 42.2V39.5M17 39.4V36.7M26 39V36.5M33 40.4V37.6"/>'
I['shanxi'] = '<path d="M9 52V37H55V52M8 52H56M27 52V44Q32 37 37 44V52M9 37V33.5H13V37M16.5 37V33.5H20.5V37M43.5 37V33.5H47.5V37M51 37V33.5H55V37M19 28Q32 18 45 28M16 28.5Q18 28.5 19 28M48 28.5Q46 28.5 45 28M24 28V37M40 28V37M32 21V17"/>'
I['inner-mongolia'] = '<path d="M13 40Q13 25 32 20Q51 25 51 40M13 40V50H51V40M13 40H51M27.5 20.9Q32 16.5 36.5 20.9M28 50V42.5H36V50M16 43L22 49M22 43L16 49M42 43L48 49M48 43L42 49M8 52H56M22 34Q32 30 42 34"/>'
I['liaoning'] = '<path d="M32 18V13M13 28Q20 27 24 18H40Q44 27 51 28ZM19 28V44M27 28V44M37 28V44M45 28V44M16 44H48M13 48H51M28 48V52M36 48V52M24 18Q32 21 40 18"/><circle cx="32" cy="11.5" r="1.6"/>'
I['jilin'] = '<path d="M32 52V17M32 24Q23 22 17 30M32 24Q41 22 47 30M32 33Q21 31 13 40M32 33Q43 31 51 40M32 42Q25 41 19 47M32 42Q39 41 45 47M14 52H50M32 17L29 14M32 17L35 14"/><g fill="#fff" stroke="none"><circle cx="17" cy="31.5" r="1.5"/><circle cx="47" cy="31.5" r="1.5"/><circle cx="13" cy="41.5" r="1.5"/><circle cx="51" cy="41.5" r="1.5"/><circle cx="19" cy="48.5" r="1.5"/><circle cx="45" cy="48.5" r="1.5"/><circle cx="20" cy="15" r="1.2"/><circle cx="46" cy="18" r="1.2"/><circle cx="13" cy="23" r="1.2"/></g>'
I['heilongjiang'] = ''.join(rot(a, 'M32 32V12M32 18.5L27.5 14.5M32 18.5L36.5 14.5M32 25L28 22M32 25L36 22') for a in range(0, 360, 60)) + '<circle cx="32" cy="32" r="3"/>'
I['jiangsu'] = f'<path d="M10 51V20H54V51M8 51H56M8 20{"".join(" q2 -2.6 4 0" for _ in range(12))}"/><circle cx="32" cy="37" r="12"/><path d="M24.5 44.5Q32 39 39.5 44.5M27 33Q29 28 33 30Q36 26 37 31"/>'
I['zhejiang'] = f'<path d="M7 41Q32 25 57 41M20 44Q32 32 44 44M7 44H57M41 8Q45 15 43.5 25M47 8Q51 17 49 27M53 9Q56 16 54.5 22M13 50.5{"".join(" q3 -2.2 6 0" for _ in range(6))}M19 55.5{"".join(" q3 -2.2 6 0" for _ in range(4))}"/>'
I['anhui'] = '<path d="M7 52L19 31L25 39L33 23L45 45L49 39L57 52M33 23Q37 16 43 14M36 12.5H48M38 16.5H51M37 8.5H45M10 42Q14 38 18 42Q22 38 26 42"/>'
I['fujian'] = '<ellipse cx="32" cy="25" rx="20" ry="7"/><ellipse cx="32" cy="25" rx="12" ry="3.8"/><path d="M12 25V42M52 25V42M12 42A20 7 0 0 0 52 42M17 34V36.5M24 35.5V38M32 36V38.5M40 35.5V38M47 34V36.5M29 48.8V45Q32 42 35 45V48.8"/>'
I['jiangxi'] = f'<path d="M27 11H37M28.5 11Q28.5 15.5 25 17.5Q14 24 16 36Q18 46 26 52H38Q46 46 48 36Q50 24 39 17.5Q35.5 15.5 35.5 11M19 25H45M18.5 43H45.5M25.5 33Q25.5 29 29 29Q32 29 32 32Q32 34 34.5 34Q38 34 38 30"/><path d="M19 39.5{"".join(" q2.2 -2 4.4 0" for _ in range(6))}" stroke-width="1.6"/>'
I['shandong'] = '<path d="M7 52L23 27L32 19L41 27L57 52M28.5 52L30.5 27M35.5 52L33.5 27M29 47H35M29.5 42H34.5M29.8 37H34.2M30.2 32H33.8M26 22.5Q32 17 38 22.5M28 22.5V27M36 22.5V27"/><circle cx="15" cy="16" r="4.5"/>'
I['henan'] = '<path d="M15 26H49M18 26Q18 45 32 45Q46 45 46 26M22 26V17H28V26M36 26V17H42V26M22 41L18.5 52M42 41L45.5 52M32 45V52M22 32H42M25 37Q27 35 29 37T33 37T37 37T41 37"/>'
I['hubei'] = f'<path d="M14 40Q28 39 38 31Q44 25.5 49 25.5M49 25.5L57 27M14 40L7 44.5M29 36.5Q24 21 37 11Q35 23 35 32.5M31 37.5Q19 27 14 15Q27 21 33 34M24 40L20 47M27 39.5L25 47M10 52.5{"".join(" q3 -2.2 6 0" for _ in range(7))}"/><circle cx="48" cy="24" r="1.5" fill="#fff" stroke="none"/>'
I['hunan'] = (f'<path d="M12 52V31Q15.5 26 19 31V52M21 52V19Q25 14 29 19V52M31 52V27Q34 23 37 27V52M39 52V14Q43 9 47 14V52M49 52V32Q52 28 55 32V52M8 52H58M15.5 28.5V25.5M25 17V13M43 11.5V7"/>'
    + f'<path d="M7 42Q10 37 15 40Q18 35 24 38Q28 34 33 38Q38 34 43 38Q48 35 52 40Q56 38 58 42Z" fill="{C}"/>')
I['guangdong'] = '<ellipse cx="32" cy="35" rx="19" ry="5.5"/><path d="M13 35V43A19 5.5 0 0 0 51 43V35M13 39.5A19 5.5 0 0 0 51 39.5M20 32Q20 25 26 25Q30 25 30 31M30 30Q31 23 36 23Q41 23 40 30M39 31Q40 25 44 26Q47 27 46 32M23 26.5L24 30M35 24L35 29M25 18Q23 15 25 12M33 16Q31 13 33 10M41 18Q39 15 41 12"/>'
I['guangxi'] = f'<path d="M6 43C8 26 13 26 15 33C17 17 25 17 26 30C29 24 33 24 35 31C37 13 46 13 47 29C49 25 55 27 58 43M6 43H58M22 49Q32 53 42 49M27 49Q32 45 37 49M42 49L49 38M12 55{"".join(" q3 -2 6 0" for _ in range(2))}M40 55{"".join(" q3 -2 6 0" for _ in range(2))}"/>'
I['hainan'] = f'<path d="M31 52Q32 38 37 24M37 24Q28 17 17 21M37 24Q31 13 24 9M37 24Q43 13 51 13M37 24Q47 22 53 30M37 24Q37 31 40 37M7 45H57M10 45A6 6 0 0 1 22 45M10 51{"".join(" q3 -2 6 0" for _ in range(7))}"/><circle cx="35" cy="28" r="1.8"/><circle cx="39.5" cy="28" r="1.8"/>'
I['sichuan'] = (f'<circle cx="19" cy="20" r="5.5" fill="#fff"/><circle cx="45" cy="20" r="5.5" fill="#fff"/><circle cx="32" cy="35" r="16.5" fill="{C}"/>'
    + '<g fill="#fff" stroke="none"><ellipse cx="25" cy="33" rx="4.2" ry="5.8" transform="rotate(35 25 33)"/><ellipse cx="39" cy="33" rx="4.2" ry="5.8" transform="rotate(-35 39 33)"/><ellipse cx="32" cy="41" rx="2.8" ry="1.9"/></g>'
    + f'<g fill="{C}" stroke="none"><circle cx="25.8" cy="32.2" r="1.4"/><circle cx="38.2" cy="32.2" r="1.4"/></g><path d="M28.5 45.5Q32 48 35.5 45.5"/>')
I['guizhou'] = '<path d="M7 20Q13 15 20 18Q32 13 44 18Q51 15 57 20M20 19Q19 32 21 44M26 17.5Q25 32 27 46M32 17V46M38 17.5Q39 32 37 46M44 19Q45 32 43 44M10 50Q32 43 54 50M14 55Q32 50 50 55"/><g fill="#fff" stroke="none"><circle cx="15" cy="45" r="1.4"/><circle cx="49" cy="45" r="1.4"/><circle cx="12" cy="40" r="1"/><circle cx="52" cy="40" r="1"/></g>'
I['yunnan'] = ('<path d="M20 56Q27 38 40 13M40 13Q53 21 46 33Q39 41 33 33Q28 24 40 13Z"/><ellipse cx="40.5" cy="27" rx="5" ry="6.5" transform="rotate(25 40.5 27)"/>'
    + '<path d="M40.8 23.5C43.2 23.5 44 27 40.8 30.5C37.6 27 38.4 23.5 40.8 23.5Z" fill="#fff" stroke="none"/><path d="M29 38L22 34M27 43L19 41M25 48L18 47M33 39L38 45M30 44L35 50" stroke-width="1.6"/>')
I['tibet'] = '<path d="M6 52L17 40H47L58 52M16 40L20 22H44L48 40M26 22V14H38V22M25 14H39M22 28H24M27 28H29M35 28H37M40 28H42M21 34H23M26 34H28M36 34H38M41 34H43M29 18H31M33 18H35M30 40V35H34V40"/>'
I['shaanxi'] = '<path d="M17 52H47M20 52V44M44 52V44M18 44H46M21 44V37M43 44V37M19.5 37H44.5M22 37V31M42 37V31M20.5 31H43.5M23 31V25.5M41 31V25.5M21.5 25.5H42.5M24 25.5V20.5M40 25.5V20.5M22.5 20.5H41.5M25 20.5V16M39 20.5V16M24 16H40M32 16V9M30 52V48Q32 46 34 48V52M30.5 41V39Q32 37.6 33.5 39V41M31 34.5V33Q32 32 33 33V34.5"/>'
I['gansu'] = '<path d="M6 42Q20 29 33 41Q44 33 58 42M6 50Q18 45 28 48M22 53Q32 58 43 52Q32 55 22 53ZM46 9A8 8 0 1 0 51 22A6.5 6.5 0 1 1 46 9Z"/><g fill="#fff" stroke="none"><circle cx="18" cy="16" r="1.1"/><circle cx="27" cy="11" r="1.1"/><circle cx="31" cy="20" r="1"/></g>'
I['qinghai'] = f'<path d="M7 33L17 22L24 28L33 17L43 28L49 23L57 33M7 37H57M30 20L33 22.5L36 20M14 25L17 27L20 25M11 43.5{"".join(" q3.5 -2.4 7 0" for _ in range(6))}M17 49.5{"".join(" q3.5 -2.4 7 0" for _ in range(4))}M24 55.5{"".join(" q3.5 -2.4 7 0" for _ in range(2))}M14 13Q16.5 10 19 13Q21.5 10 24 13"/>'
I['ningxia'] = ('<path d="M12 52Q30 42 48 12M22 45Q27 49 31 47M29 39Q27 34 31 31M36 31Q41 34 44 31M38 23Q36 19 39 15"/>'
    + '<path d="M24 45Q18 40 13 42Q18 47 24 45ZM43 22Q50 20 52 14Q45 15 43 22ZM34 31Q32 24 26 22Q28 29 34 31Z"/>'
    + '<g fill="#fff" stroke="none">' + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="2.8" ry="4" transform="rotate({r} {x} {y})"/>' for x,y,r in [(31.5,50.5,-20),(31,27.5,10),(45.5,34,-15),(39.5,12,20)]) + '</g>')
I['xinjiang'] = ('<path d="M32 9V16M32 13Q41 6 47 13Q39 17 32 13Z"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="4.6"/>' for x,y in [(23,21),(32,20),(41,21),(27.5,29.5),(36.5,29.5),(23,29.5) if False else (32,38) ,(27.5,46),(36.5,46),(32,54) if False else (41,38),(23,38)]) )
I['taiwan'] = ('<path d="M25 52V44H39V52M21 52H43M32 13V5M28.5 16V13H35.5V16"/>'
    + ''.join(f'<path d="M25.5 {44-4.6*i}L24.3 {44-4.6*(i+1)}H39.7L38.5 {44-4.6*i}Z"/>' for i in range(6)) )
I['hong-kong'] = f'<path d="M9 42Q13 50 21 50H43Q51 50 55 42ZM25 42V10M41 42V17M25 10Q14 20 16 38H25M41 17Q51 24 49 38H41M18.5 21H25M16.6 27.5H25M16 33H25M41 23H46.5M41 28.5H48.5M41 33.5H49M33 42V30M33 30H38L33 26"/><path d="M8 55{"".join(" q3 -2 6 0" for _ in range(8))}"/>'
I['macau'] = '<path d="M13 52V36H51V52M17 36V26H47V36M21 26V18H43V26M23 18L32 10L41 18M32 10V5.5M30 7H34M10 52H54M20 52V45Q22.5 41.5 25 45V52M29 52V44Q32 40 35 44V52M39 52V45Q41.5 41.5 44 45V52M24 34V30Q26 28 28 30V34M36 34V30Q38 28 40 30V34M30 24V21.5Q32 19.5 34 21.5V24"/>'
