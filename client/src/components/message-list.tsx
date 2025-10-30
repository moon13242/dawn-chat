import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageBubble } from "@/components/message-bubble";
import { MessageSquare } from "lucide-react";
import type { Message } from "@shared/schema";

interface MessageListProps {
  messages: Message[];
  currentPeerId: string;
  myPeerId: string;
  decrypt: (peerId: string, ciphertext: string, iv: string) => Promise<string>;
}

interface DecryptedMessage extends Message {
  decryptedContent?: string;
}

export function MessageList({ messages, currentPeerId, myPeerId, decrypt }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [decryptedMessages, setDecryptedMessages] = useState<DecryptedMessage[]>([]);

  useEffect(() => {
    const decryptMessages = async () => {
      const decrypted: DecryptedMessage[] = [];
      
      for (const message of messages) {
        if (message.encrypted && message.content.includes(':::')) {
          try {
            const [ciphertext, iv] = message.content.split(':::');
            // Always use currentPeerId (the remote peer) for shared key lookup
            const plaintext = await decrypt(currentPeerId, ciphertext, iv);
            decrypted.push({ ...message, decryptedContent: plaintext });
          } catch (error) {
            console.error('Failed to decrypt message:', error);
            decrypted.push({ ...message, decryptedContent: '[Decryption failed]' });
          }
        } else {
          decrypted.push({ ...message, decryptedContent: message.content });
        }
      }
      
      setDecryptedMessages(decrypted);
    };
    
    decryptMessages();
  }, [messages, currentPeerId, myPeerId, decrypt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [decryptedMessages]);

  if (decryptedMessages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <MessageSquare className="w-12 h-12 text-muted-foreground/40 mx-auto" />
          <p className="text-muted-foreground text-sm">
            No messages yet
          </p>
          <p className="text-muted-foreground/60 text-xs">
            Start the conversation with end-to-end encryption
          </p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1 p-6" ref={scrollRef}>
      <div className="space-y-4 max-w-4xl mx-auto">
        {decryptedMessages.map((message, index) => {
          const isOwn = message.senderId === myPeerId;
          const showTimestamp = index === 0 || 
            decryptedMessages[index - 1].senderId !== message.senderId;

          return (
            <MessageBubble
              key={message.id}
              message={message}
              decryptedContent={message.decryptedContent}
              isOwn={isOwn}
              showTimestamp={showTimestamp}
            />
          );
        })}
      </div>
    </ScrollArea>
  );
}
