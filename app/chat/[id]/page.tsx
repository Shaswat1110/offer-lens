import { Suspense } from "react";
import { Workspace } from "@/components/chat/Workspace";

async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Workspace id={id} />;
}

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <Chat params={params} />
    </Suspense>
  );
}
