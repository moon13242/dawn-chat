import { useState, useRef, KeyboardEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChatInputProps {
  peerId: string;
  myPeerId: string;
  sendMessage: (message: any) => boolean;
  isConnected: boolean;
  encrypt: (peerId: string, message: string) => Promise<{ ciphertext: string; iv: string }>;
}

export function ChatInput({ peerId, myPeerId, sendMessage, isConnected, encrypt }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      try {
        // Encrypt the message
        const { ciphertext, iv } = await encrypt(peerId, content);
        
        // Combine ciphertext and IV for consistent storage format
        const encryptedContent = `${ciphertext}:::${iv}`;
        
        // Try WebSocket first if connected
        if (isConnected) {
          const sent = sendMessage({
            senderId: myPeerId,
            receiverId: peerId,
            content: encryptedContent,
            encrypted: true,
          });
          
          if (sent) {
            return { success: true };
          }
        }
        
        // Fallback to HTTP
        return apiRequest('POST', '/api/messages', {
          senderId: myPeerId,
          receiverId: peerId,
          content: encryptedContent,
          encrypted: true,
          status: 'sent',
        });
      } catch (error) {
        console.error('Encryption failed:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/messages', peerId] });
      setMessage("");
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    },
    onError: () => {
      toast({
        title: "Failed to send message",
        description: "Please check your connection and try again",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    const trimmed = message.trim();
    if (!trimmed || sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  return (
    <div className="p-4 border-t border-cyber-green/20 bg-black/40 backdrop-blur-sm">
      <div className="max-w-4xl mx-auto flex items-end gap-3">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder="Type an encrypted message..."
            className="w-full px-4 py-3 bg-cyber-dark border border-cyber-green/30 rounded-lg 
                     text-foreground placeholder:text-cyber-green/30 
                     focus:outline-none focus:ring-2 focus:ring-cyber-green/50
                     resize-none max-h-32 font-sans"
            rows={1}
            data-testid="input-message"
          />
        </div>
        <Button
          onClick={handleSubmit}
          disabled={!message.trim() || sendMessageMutation.isPending}
          className="bg-cyber-green/10 text-cyber-green border border-cyber-green/30 
                   hover:bg-cyber-green/20 disabled:opacity-50 disabled:cursor-not-allowed"
          size="icon"
          data-testid="button-send"
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
