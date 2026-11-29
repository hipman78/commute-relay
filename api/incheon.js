// 인천시 버스 API 중계 (Vercel 서울 리전에서 실행 → 한국 IP로 요청)
// 환경변수: DATA_GO_KR_KEY (공공데이터포털 키), RELAY_TOKEN (아무 긴 문자열, Cloudflare Worker와 같게)
// 예: /api/incheon?op=busArrivalService/getAllRouteBusArrivalList&bstopId=168000790&t=토큰
export default async function handler(req, res) {
  const u = new URL(req.url, "http://localhost");
  const token = req.headers["x-relay-token"] || u.searchParams.get("t");
  if (!process.env.RELAY_TOKEN || token !== process.env.RELAY_TOKEN) {
    return res.status(403).send("forbidden");
  }
  const op = u.searchParams.get("op") || "";
  if (!/^(busArrivalService|busLocationService|busStationService)\/[A-Za-z]+$/.test(op)) {
    return res.status(400).send("bad op");
  }
  const q = new URLSearchParams(u.searchParams);
  q.delete("op"); q.delete("t");
  q.set("serviceKey", process.env.DATA_GO_KR_KEY || "");
  if (!q.has("pageNo")) q.set("pageNo", "1");
  if (!q.has("numOfRows")) q.set("numOfRows", "30");
  try {
    const r = await fetch(`http://apis.data.go.kr/6280000/${op}?${q.toString()}`, { headers: { Accept: "application/xml" } });
    const t = await r.text();
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Relay-Region", process.env.VERCEL_REGION || "unknown");
    return res.status(r.status).send(t);
  } catch (e) {
    return res.status(502).send("relay fetch failed: " + (e && e.message));
  }
}
