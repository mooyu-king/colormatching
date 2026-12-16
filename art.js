// 轮廓和图案只提供记忆线索，得分仅比较可变色区。
export function picture(theme,i,color){
 if(!theme)return ''
 const flags=[
  '<circle fill="currentColor" cx="60" cy="40" r="24"/>',
  '<path fill="currentColor" d="M0 0h40v80H0z"/><path fill="#ce2b37" d="M80 0h40v80H80z"/>',
  '<path fill="currentColor" d="M0 0h40v80H0z"/><path fill="#ef4135" d="M80 0h40v80H80z"/>',
  '<path fill="black" d="M0 0h120v27H0z"/><path fill="#d00" d="M0 27h120v27H0z"/><path fill="currentColor" d="M0 54h120v26H0z"/>',
  '<path fill="currentColor" d="M0 0h120v40H0z"/><path fill="#ffd700" d="M0 40h120v40H0z"/>'
 ]
 const ears=[
  '<path d="M23 45Q18 -6 28 7L62 31 95 6Q104 -1 97 45Z"/>',
  '<ellipse cx="43" cy="24" rx="10" ry="24"/><ellipse cx="77" cy="24" rx="10" ry="24"/>',
  '<circle cx="32" cy="26" r="17"/><circle cx="88" cy="26" r="17"/>',
  '<circle cx="40" cy="29" r="17"/><circle cx="80" cy="29" r="17"/>',
  '<path d="M29 53 11 3 52 24H68L109 3 91 53Z"/>'
 ]
 const eyes=[41,79].map(x=>`<g transform="translate(${x} ${i===3?28:46})"><ellipse fill="#fff" rx="8" ry="10"/><ellipse rx="6" ry="8"/><circle fill="white" cx="-2" cy="-3" r="2.3"/></g>`).join('')
 const face=`<g fill="currentColor">${ears[i]}<ellipse cx="60" cy="48" rx="40" ry="31"/></g>
 ${i===4?'<path fill="white" d="M18 51q26 -4 42 9 16-13 42-9Q60 107 18 51"/>':''}
 <g fill="#282139">${eyes}<path d="M53 56q7 10 14 0" fill="none" stroke="#282139" stroke-linecap="round" stroke-width="3"/></g>
 <path d="M33 57h6m42 0h6" stroke="#ffb5bb" stroke-width="5" stroke-linecap="round"/>`
 return `<svg class="portrait" aria-hidden="true" viewBox="0 0 120 80" style="color:${color}">${theme===1?face:'<path fill="white" d="M0 0h120v80H0z"/>'+flags[i]} </svg>`
}
// 曲面颜料高光和折痕随底色绘制
export function dollop(i,color){
 const id='d'+i
 return `<svg viewBox="0 0 90 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <radialGradient id="${id}" cx=".38" cy=".37" r=".68">
 <stop stop-color="white" stop-opacity=".38"/><stop offset=".47" stop-color="white" stop-opacity="0"/><stop offset=".78" stop-color="#221139" stop-opacity=".10"/><stop offset=".95" stop-color="#221139" stop-opacity=".27"/><stop offset="1" stop-color="#221139" stop-opacity=".34"/></radialGradient>
 <linearGradient id="w${id}" x2=".25" y2="1"><stop stop-color="#fff" stop-opacity=".86"/><stop offset=".56" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#130f31" stop-opacity=".18"/></linearGradient>
 <path id="p${id}" d="M57 5C48 21 78 21 81 44 87 85 7 83 8 49 7 23 39 24 57 5Z"/>
 </defs>
 <ellipse cx="46" cy="62" rx="34" ry="11" fill="#36214a" opacity=".1"/>
 <use href="#p${id}" fill="${color}"/><use href="#p${id}" fill="url(#${id})"/>
 <path d="M56 8C49 30 67 23 68 38 68 60 14 65 18 44 21 26 46 26 56 8Z" fill="url(#w${id})"/>
 <path d="M54 15C43 31 62 33 46 40S27 32 54 15" fill="url(#w${id})"/>
 <path d="M17 45Q21 36 31 33m-16 17v2" stroke="#fff" stroke-opacity=".85" stroke-linecap="round" stroke-width="4" fill="none"/>
 <path d="M38 65Q63 66 74 50" stroke="#fff" stroke-opacity=".46" stroke-linecap="round" stroke-width="2" fill="none"/></svg>`
}
