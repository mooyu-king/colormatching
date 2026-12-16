const paths={
 plus:'M5 12h14M12 5v14',
 minus:'M5 12h14',
 face:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 9h.1M16 9h.1M8 15q4 4 8 0',
 flag:'M5 22V4q4-3 8-1t7 0v10q-4 2-8 0t-7 1',
 play:'M6 4q0-2 2-1l12 8q1.5 1 0 2L8 21q-2 1-2-1Z',
 book:'M3 5q4-3 9 0 5-3 9 0v15q-4-3-9 0-5-3-9 0ZM12 5v15',
 install:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 mix:'M12 3a9 9 0 1 0 0 18c5 0-1-6 4-6h2a3 3 0 0 0 3-3 9 9 0 0 0-9-9ZM7 12h.6M10 8h.6M15 8h.6M17 11.5h.6',
 match:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 memory:'M12 7C12 1 5 2 6 7q-4 1-2 6-2 4 2 5c0 5 6 4 6 0V7Zm0 0c0-6 7-5 6 0q4 1 2 6 2 4-2 5c0 5-6 4-6 0M6 7q2 0 2 2m10-2q-2 0-2 2M4 13q3-1 4 2m12-2q-3-1-4 2',
 daily:'M7 2v4m10-4v4M3 9h18M5 4h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm4 11 2 2 4-4',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q5 6 0 12',
 quiet:'M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m-5 0 5-5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.1',
 undo:'M8 5 3 10l5 5M4 10h10q7 0 7 6v3',
 reset:'M3 4v6h6m-6 0a9 9 0 1 1 .6 6',
 hint:'M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4',
 check:'m5 12 4.6 4.6L20 6.5',
 arrow:'M4 12h16m-7-7 7 7-7 7',
 down:'m6 9 6 6 6-6',
 level:'M4 19v-4m5 4v-8m5 8V7m5 12V3',
 share:'M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2',
 copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2Zm5-4V3H3v12h1',
 email:'M2 5h20v14H2Zm0 0 10 8L22 5',
 star:'m12 2 3 6.5 7 1-5 5 1.3 7L12 18l-6.3 3.5 1.3-7-5-5 7-1Z',
 drop:'M12 2Q5 10 5 14a7 7 0 1 0 14 0q0-4-7-12Z',
 close:'M5 5L15 15M15 5L5 15',
}
export function icon(k){
  return '<svg class="icon" viewBox="0 0 '+(k==='close'?'20 20':'24 24')+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
}
export const btn=(id,k,name,style='tool',label=false)=>'<button type="button" id="'+id+'" title="'+name+'" aria-label="'+name+'" class="'+style+'">'+icon(k)+(label?'<span>'+name+'</span>':'')+'</button>'
