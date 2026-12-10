import { useParams } from "@/lib/router";
import { ServerNewsDetail } from "../../components/news/ServerNews";

export default function NewsDetail() {
  const { id = "" } = useParams();
  return <ServerNewsDetail slug={id} />;
}
