import type { Conversation } from "@/types";
import { ConversationList } from "@/components/chat/ConversationList";

// İşçilerden gelen ve işverenin başlattığı sohbetler.
export function MessagesTab({
  conversations,
  loading,
  error,
  onOpen,
}: {
  conversations: Conversation[];
  loading: boolean;
  error: string | null;
  onOpen: (c: Conversation) => void;
}) {
  return (
    <ConversationList
      conversations={conversations}
      loading={loading}
      error={error}
      emptyText="İşçiler ilanların hakkında yazdığında burada görünür. Başvurular veya İşçiler kartlarından da sohbet başlatabilirsin."
      onOpen={onOpen}
    />
  );
}
