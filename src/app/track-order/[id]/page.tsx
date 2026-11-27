"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Loading from "@/app/components/ui/Loading";

export default function TrackOrderRedirect() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  useEffect(() => {
    if (id) router.replace(`/track/${id}`);
  }, [id, router]);

  return <Loading />;
}
