/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // 공유 그림(OG)에 한글을 쓰려고 읽는 글꼴 파일을 배포본에 함께 넣는다
  outputFileTracingIncludes: { "/p/[code]/opengraph-image": ["./assets/fonts/**"], "/opengraph-image": ["./assets/fonts/**"] },
};
export default nextConfig;
