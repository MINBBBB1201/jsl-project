/** 해상 프레임 파일을 주소별로 한 번만 받는다(미리 받기와 재생기가 같은 Promise 를 쓴다). */
export function seaFrameBlob(url: string, init?: RequestInit): Promise<Blob>
