import { useState, useEffect, useCallback } from 'react';

const KEY = 'anon_chat_coins';
const INITIAL = 30;
const AIRDROP_FLAG = 'anon_chat_coins_airdrop_v1';
const AIRDROP_AMOUNT = 50;

export function useCoins() {
  const [coins, setCoins] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? Number(raw) : INITIAL;
    } catch (e) {
      return INITIAL;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, String(coins));
    } catch (e) {
      // ignore
    }
  }, [coins]);

  // One-time airdrop: add 50 coins to every user once per app (flagged)
  useEffect(() => {
    try {
      const flag = localStorage.getItem(AIRDROP_FLAG);
      if (!flag) {
        setCoins(prev => prev + AIRDROP_AMOUNT);
        localStorage.setItem(AIRDROP_FLAG, '1');
      }
    } catch (e) {
      // ignore
    }
  }, []);

  // Sync across tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        try {
          setCoins(e.newValue ? Number(e.newValue) : INITIAL);
        } catch (err) {
          // ignore
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const spend = useCallback((amount: number) => {
    if (amount <= 0) return true;
    if (coins >= amount) {
      setCoins(prev => prev - amount);
      return true;
    }
    return false;
  }, [coins]);

  const add = useCallback((amount: number) => {
    if (amount <= 0) return;
    setCoins(prev => prev + amount);
  }, []);

  const reset = useCallback(() => {
    setCoins(INITIAL);
  }, []);

  return { coins, spend, add, reset };
}
