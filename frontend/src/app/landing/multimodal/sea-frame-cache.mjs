/* 해상 프레임 다운로드를 한 번으로 묶는다. 페이지(multimodal-journey.tsx)가 유휴 시간에 미리 받기를 시작하고
   재생기도 같은 파일을 받는데, 둘이 동시에 나가면 브라우저 캐시가 막지 못해 실제로 두 번 받았다(1440px 한 번에
   중복 114장, 약 7.7MB). 주소별 Promise 를 window 에 두고 먼저 연 쪽 것을 같이 쓴다. 미리 받기가 실패·중단되면 다시 받는다. */
export function seaFrameBlob(url,init){
 const shared=window.__jslSeaFrames||(window.__jslSeaFrames=new Map());
 const fresh=()=>fetch(url,init).then(r=>r.ok?r.blob():Promise.reject(new Error(r.status)));
 let pending=shared.get(url);
 if(!pending){pending=fresh();shared.set(url,pending);}
 return pending.catch(()=>{const retry=fresh();shared.set(url,retry);return retry;});
}
