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
  onOpenDiscovery: () => void;
}

export function ChatWindow({ peer, myPeerId, sendMessage, isConnected, encrypt, decrypt, onOpenDiscovery }: ChatWindowProps) {
  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ['/api/messages', peer?.id],
    enabled: !!peer,
  });

  if (!peer) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="max-w-md text-center space-y-6">
          <Shield className="w-24 h-24 text-cyber-green/30 mx-auto" />
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-cyber-green font-mono">
              SECURE MESH NETWORK
            </h2>
            <p className="text-cyber-green/60 text-sm">
              Select a peer from the sidebar or add a new connection to start encrypted messaging
            </p>
          </div>
          <Button
            onClick={onOpenDiscovery}
            className="bg-cyber-green/10 text-cyber-green border border-cyber-green/30 hover:bg-cyber-green/20 font-mono"
            data-testid="button-add-peer-empty"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Add Peer
          </Button>
          <div className="mt-8 p-4 bg-black/40 border border-cyber-green/20 rounded-lg">
            <p className="text-xs text-cyber-green/50 font-mono">
              ⚡ No servers • No clouds • No metadata leaks
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-cyber-green/20 bg-black/40 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-cyber-green">
              {peer.name}
            </h2>
            <p className="text-xs text-cyber-green/50 font-mono">
              {peer.id}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge 
              variant="outline" 
              className={`font-mono text-xs gap-1.5 ${
                isConnected 
                  ? 'bg-cyber-green/10 text-cyber-green border-cyber-green/30' 
                  : 'bg-red-500/10 text-red-500 border-red-500/30'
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
      />
    </div>
  );
}
