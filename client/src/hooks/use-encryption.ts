import { useState, useEffect, useCallback } from "react";
import { generateKeyPair, deriveSharedKey, encryptMessage, decryptMessage } from "@/lib/crypto";

interface KeyStore {
  publicKey: string;
  privateKey: string;
  sharedKeys: Map<string, CryptoKey>;
}

export function useEncryption() {
  const [keyStore, setKeyStore] = useState<KeyStore | null>(null);

  useEffect(() => {
    const initKeys = async () => {
      // Migrate old cypherChat_ keys to dawnChat_
      const oldKeys = localStorage.getItem('cypherChat_keys');
      if (oldKeys && !localStorage.getItem('dawnChat_keys')) {
        localStorage.setItem('dawnChat_keys', oldKeys);
        localStorage.removeItem('cypherChat_keys');
      }
      
      const oldSharedKeys = localStorage.getItem('cypherChat_sharedKeys');
      if (oldSharedKeys && !localStorage.getItem('dawnChat_sharedKeys')) {
        localStorage.setItem('dawnChat_sharedKeys', oldSharedKeys);
        localStorage.removeItem('cypherChat_sharedKeys');
      }
      
      const stored = localStorage.getItem('dawnChat_keys');
      
      if (stored) {
        const { publicKey, privateKey } = JSON.parse(stored);
        
        // Load shared keys from localStorage
        const sharedKeysData = localStorage.getItem('dawnChat_sharedKeys');
        const sharedKeys = new Map<string, CryptoKey>();
        
        if (sharedKeysData) {
          const savedPeers = JSON.parse(sharedKeysData);
          for (const [peerId, peerPublicKey] of Object.entries(savedPeers)) {
            try {
              const sharedKey = await deriveSharedKey(privateKey, peerPublicKey as string);
              sharedKeys.set(peerId, sharedKey);
            } catch (error) {
              console.error(`Failed to derive key for peer ${peerId}:`, error);
            }
          }
        }
        
        setKeyStore({
          publicKey,
          privateKey,
          sharedKeys,
        });
      } else {
        const keys = await generateKeyPair();
        localStorage.setItem('dawnChat_keys', JSON.stringify(keys));
        setKeyStore({
          ...keys,
          sharedKeys: new Map(),
        });
      }
    };

    initKeys();
  }, []);

  const addPeerKey = useCallback(async (peerId: string, peerPublicKey: string) => {
    if (!keyStore) return;

    const existingKey = keyStore.sharedKeys.get(peerId);
    if (existingKey) return;

    try {
      const sharedKey = await deriveSharedKey(keyStore.privateKey, peerPublicKey);
      const newSharedKeys = new Map(keyStore.sharedKeys);
      newSharedKeys.set(peerId, sharedKey);
      
      const sharedKeysData = localStorage.getItem('dawnChat_sharedKeys');
      const savedPeers = sharedKeysData ? JSON.parse(sharedKeysData) : {};
      savedPeers[peerId] = peerPublicKey;
      localStorage.setItem('dawnChat_sharedKeys', JSON.stringify(savedPeers));
      
      setKeyStore({
        ...keyStore,
        sharedKeys: newSharedKeys,
      });
    } catch (error) {
      console.error('Failed to derive shared key:', error);
    }
  }, [keyStore]);

  const encrypt = useCallback(async (peerId: string, message: string) => {
    if (!keyStore) throw new Error('Keys not initialized');
    
    const sharedKey = keyStore.sharedKeys.get(peerId);
    if (!sharedKey) throw new Error('No shared key for peer');

    return await encryptMessage(message, sharedKey);
  }, [keyStore]);

  const decrypt = useCallback(async (peerId: string, ciphertext: string, iv: string) => {
    if (!keyStore) {
      console.error('Decrypt failed: Keys not initialized');
      throw new Error('Keys not initialized');
    }
    
    const sharedKey = keyStore.sharedKeys.get(peerId);
    if (!sharedKey) {
      console.error(`Decrypt failed: No shared key for peer ${peerId}`);
      console.error('Available peer keys:', Array.from(keyStore.sharedKeys.keys()));
      throw new Error(`No shared key for peer ${peerId}`);
    }

    return await decryptMessage(ciphertext, iv, sharedKey);
  }, [keyStore]);

  const setKeys = useCallback(async (newPublicKey: string, newPrivateKey: string, sharedKeys?: Record<string, string>) => {
    const sharedKeyMap = new Map<string, CryptoKey>();
    
    if (sharedKeys) {
      for (const [peerId, peerPublicKey] of Object.entries(sharedKeys)) {
        try {
          const sharedKey = await deriveSharedKey(newPrivateKey, peerPublicKey);
          sharedKeyMap.set(peerId, sharedKey);
        } catch (error) {
          console.error(`Failed to derive key for peer ${peerId}:`, error);
        }
      }
    }
    
    setKeyStore({
      publicKey: newPublicKey,
      privateKey: newPrivateKey,
      sharedKeys: sharedKeyMap,
    });

    localStorage.setItem('dawnChat_keys', JSON.stringify({
      publicKey: newPublicKey,
      privateKey: newPrivateKey,
    }));

    if (sharedKeys) {
      localStorage.setItem('dawnChat_sharedKeys', JSON.stringify(sharedKeys));
    }
  }, []);

  const hasKeyForPeer = useCallback((peerId: string): boolean => {
    if (!keyStore) return false;
    return keyStore.sharedKeys.has(peerId);
  }, [keyStore]);

  return {
    publicKey: keyStore?.publicKey,
    privateKey: keyStore?.privateKey,
    addPeerKey,
    encrypt,
    decrypt,
    setKeys,
    hasKeyForPeer,
    isReady: !!keyStore,
  };
}
