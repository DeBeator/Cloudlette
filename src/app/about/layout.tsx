import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Cloudlette",
  description:
    "Learn about Cloudlette in Berger, Lagos State, Nigeria — bags, shoes, and tops.",
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
