import { useQuery } from "@tanstack/react-query";
import { MessageList } from "@/components/message-list";
import { ChatInput } from "@/components/chat-input";
import { EncryptionBadge } from "@/components/encryption-badge";
import { Shield, UserPlus, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Peer, Message } from "@shared/schema";

interface ChatWindowProps {
  peer: Peer | undefined;
  myPeerId: string;
  sendMessage: (message: any) => boolean;
  isConnected: boolean;
  encrypt: (peerId: string, message: string) => Promise<{ ciphertext: string; iv: string }>;
  decrypt: (peerId: string, ciphertext: string, iv: string) => Promise<string>;
  hasKeyForPeer: (peerId: string) => boolean;
  onOpenDiscovery: () => void;
}

export function ChatWindow({ peer, myPeerId, sendMessage, isConnected, encrypt, decrypt, hasKeyForPeer, onOpenDiscovery }: ChatWindowProps) {
  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ['/api/messages', peer?.id],
    enabled: !!peer,
  });

  if (!peer) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="max-w-md text-center space-y-6">
          <Shield className="w-24 h-24 text-primary/40 mx-auto" />
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">
              Secure Mesh Network
            </h2>
            <p className="text-muted-foreground text-sm">
              Select a peer from the sidebar or add a new connection to start encrypted messaging
            </p>
          </div>
          <Button
            onClick={onOpenDiscovery}
            variant="default"
            data-testid="button-add-peer-empty"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Add Peer
          </Button>
          <div className="mt-8 p-4 bg-muted/30 border border-border rounded-lg">
            <p className="text-xs text-muted-foreground font-mono">
              Decentralized • Encrypted • Private
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-card-foreground">
              {peer.name}
            </h2>
            <p className="text-xs text-muted-foreground font-mono">
              {peer.id}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant="outline" 
              className={`text-xs gap-1.5 ${
                isConnected 
                  ? 'bg-primary/10 text-primary border-primary/30' 
                  : 'bg-destructive/10 text-destructive border-destructive/30'
              }`}
            >
              {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isConnected ? 'Connected' : 'Offline'}
            </Badge>
            <EncryptionBadge />
          </div>
        </div>
      </div>

      {/* Messages */}
      <MessageList messages={messages} currentPeerId={peer.id} myPeerId={myPeerId} decrypt={decrypt} />

      {/* Input */}
      <ChatInput 
        peerId={peer.id} 
        myPeerId={myPeerId}
        sendMessage={sendMessage}
        isConnected={isConnected}
        encrypt={encrypt}
        hasKey={hasKeyForPeer(peer.id)}
      />
    </div>
  );
}
