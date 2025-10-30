import { useEffect, useRef, useState, useCallback } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Message, Peer } from "@shared/schema";

interface WebSocketMessage {
  type: 'chat_message' | 'message_sent' | 'peer_status';
  message?: Message;
  sender?: Peer;
  peerId?: string;
  status?: string;
}

export function useWebSocket(peerId: string | null, onNewMessage?: (senderId: string) => void) {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const isIntentionalClose = useRef(false);
  const onNewMessageRef = useRef(onNewMessage);

  // Keep the ref up to date without triggering reconnection
  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  }, [onNewMessage]);

  const connect = useCallback(() => {
    if (!peerId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws?peerId=${peerId}`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
      };

      ws.onmessage = async (event) => {
        try {
          const data: WebSocketMessage = JSON.parse(event.data);
          
          if (data.type === 'chat_message' && data.message && data.sender) {
            // Auto-add sender to peer list if not already added
            if (data.sender) {
              try {
                const existingPeers = queryClient.getQueryData<Peer[]>(['/api/peers']) || [];
                const peerExists = existingPeers.find(p => p.id === data.sender?.id);
                
                if (!peerExists) {
                  // Add sender to peer list
                  await apiRequest('POST', '/api/peers', {
                    id: data.sender.id,
                    name: data.sender.name,
                    publicKey: data.sender.publicKey,
                    status: data.sender.status || 'online',
                  });
                }
              } catch (error) {
                console.error('Failed to auto-add sender to peer list:', error);
              }
            }
            
            // Invalidate queries to refetch
            queryClient.invalidateQueries({ queryKey: ['/api/peers'] });
            queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
            
            // Notify parent component to auto-select this chat using the ref
            if (onNewMessageRef.current && data.message.senderId) {
              onNewMessageRef.current(data.message.senderId);
            }
          } else if (data.type === 'message_sent' && data.message) {
            // Update local cache with sent message
            queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
          } else if (data.type === 'peer_status') {
            // Update peer status
            queryClient.invalidateQueries({ queryKey: ['/api/peers'] });
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        
        // Only reconnect if this wasn't an intentional close
        if (!isIntentionalClose.current) {
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log('Attempting to reconnect...');
            connect();
          }, 3000);
        } else {
          isIntentionalClose.current = false;
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
    }
  }, [peerId]);

  const sendMessage = useCallback((message: {
    senderId: string;
    receiverId: string;
    content: string;
    encrypted: boolean;
  }) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'chat_message',
        ...message,
      }));
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    connect();

    return () => {
      isIntentionalClose.current = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { isConnected, sendMessage };
}
