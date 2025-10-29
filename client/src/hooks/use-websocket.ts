import { useEffect, useRef, useState, useCallback } from "react";
import { queryClient } from "@/lib/queryClient";
import type { Message } from "@shared/schema";

interface WebSocketMessage {
  type: 'chat_message' | 'message_sent' | 'peer_status';
  message?: Message;
  peerId?: string;
  status?: string;
}

export function useWebSocket(peerId: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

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

      ws.onmessage = (event) => {
        try {
          const data: WebSocketMessage = JSON.parse(event.data);
          
          if (data.type === 'chat_message' && data.message) {
            // Invalidate messages query to refetch and show new message
            queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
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
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('Attempting to reconnect...');
          connect();
        }, 3000);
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
