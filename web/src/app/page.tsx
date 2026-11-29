import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";

export const metadata = {
  title: "Estante Musical · Partituras da orquestra e do louvor",
  description: "Guarde, organize e encontre as partituras da sua orquestra ou grupo de louvor. PDFs, sites e Google Drive em um só lugar, com busca pelo seu instrumento.",
};

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (!session) return <Landing />;
  return <Dashboard />;
}
