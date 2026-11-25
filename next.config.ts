import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Yerel ağdaki cihazlardan (ör. telefon) geliştirme sunucusuna erişim
  allowedDevOrigins: ["192.168.1.6"],
};

export default nextConfig;
