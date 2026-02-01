import { motion } from "framer-motion";
import { ArrowLeft, Users, Coins, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ChatRoom from "@/components/chat/ChatRoom";
import { Button } from "@/components/ui/button";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";
import { useEffect, useState } from "react";
import { useChat } from "@/hooks/useChat";
import { useCoins } from "@/hooks/useCoins";
import { toast } from "sonner";

const Chat = () => {
  const { onlineCount, refreshCount } = useOnlineUsers();
  const chat = useChat();
  const navigate = useNavigate();
  const { coins, spend, add, reset } = useCoins();
  const [justCharged, setJustCharged] = useState<number>(0);
  const [adWatchCooldown, setAdWatchCooldown] = useState(0);

  const spendAndNotify = (amount: number) => {
    const ok = spend(amount);
    if (ok) {
      setJustCharged(amount);
      window.setTimeout(() => setJustCharged(0), 2000);
    }
    return ok;
  };

  const handleWatchAd = () => {
    if (adWatchCooldown > 0) {
      toast.info(`Please wait ${adWatchCooldown}s before watching another ad`);
      return;
    }
    
    // Simulate ad watching (3 second delay)
    toast.loading('Watching ad...');
    setTimeout(() => {
      add(5);
      toast.success('You earned 5 coins! 🎉');
      setAdWatchCooldown(60); // 60 second cooldown between ads
    }, 3000);
  };

  // Handle ad cooldown timer
  useEffect(() => {
    if (adWatchCooldown <= 0) return;
    const timer = setInterval(() => {
      setAdWatchCooldown(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [adWatchCooldown]);

  const handleBack = async () => {
    try {
      // attempt to disconnect active chat before navigating home
      await chat.disconnect();
    } catch (e) {
      console.warn('Failed to disconnect before navigating home', e);
    }
    navigate('/');
  };

  // Refresh count on mount
  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-purple-900/20 flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-lg">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Button onClick={handleBack} variant="ghost" size="sm" className="gap-2 hover:bg-purple-500/20">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
          
          <motion.div 
            className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-gradient-to-r from-red-500/20 via-red-500/20 to-red-400/20 border border-red-500/30"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="flex items-center gap-2 px-2 py-1 rounded bg-card/30 border border-red-500/20 relative">
              <Coins className="h-4 w-4 text-yellow-400" />
              <span className="text-sm font-medium text-foreground">{coins.toLocaleString()}</span>
              {justCharged > 0 && (
                <span className="absolute -right-4 -top-2 text-xs text-red-400 font-semibold">-{justCharged}</span>
              )}
            </div>

            <Button
              onClick={handleWatchAd}
              disabled={adWatchCooldown > 0}
              size="sm"
              className="bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white text-xs h-6 px-2 gap-1"
            >
              <Video className="h-3 w-3" />
              {adWatchCooldown > 0 ? `${adWatchCooldown}s` : 'Watch Ad for Coins'}
            </Button>

            <Users className="h-4 w-4 text-red-400" />
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm font-medium bg-gradient-to-r from-red-600 via-red-500 to-red-400 bg-clip-text text-transparent">
              {onlineCount.toLocaleString()} online
            </span>
          </motion.div>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 container mx-auto px-4 py-6 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="h-[calc(100vh-140px)]"
        >
          <ChatRoom {...chat} coins={coins} spend={spendAndNotify} addCoins={add} resetCoins={reset} />
        </motion.div>
      </main>
    </div>
  );
};

export default Chat;
