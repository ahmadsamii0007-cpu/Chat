import { useRef, useEffect, useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ChatHeader from "./ChatHeader";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import TypingIndicator from "./TypingIndicator";
import MatchingAnimation from "./MatchingAnimation";
import UserProfileForm, { UserProfile } from "./UserProfileForm";
import DisconnectNotification from "./DisconnectNotification";
import ReportDialog from "./ReportDialog";
import { Button } from "@/components/ui/button";
import { RefreshCw, Sparkles, User, MapPin, Heart, Edit2, X } from "lucide-react";
import { toast } from "sonner";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";
import { useProfileStorage } from "@/hooks/useProfileStorage";
import type {
  ChatStatus,
  Message as ChatMessageType,
  PartnerInfo as ChatPartnerInfo,
  UserProfile as ChatUserProfile,
} from "@/hooks/useChat";

interface ChatRoomProps {
  status: ChatStatus;
  messages: ChatMessageType[];
  isPartnerTyping: boolean;
  partnerInfo: ChatPartnerInfo | null;
  partnerLeft: boolean;
  initiateChat: () => void;
  startMatching: (profile: UserProfile) => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  setTyping: (isTyping: boolean) => Promise<void>;
  disconnect: () => Promise<void>;
  findNew: () => Promise<void>;
  reportUser: (reason?: string) => Promise<void>;
  userProfile: ChatUserProfile | null;
  // Coins (lifted from parent so header updates immediately)
  coins: number;
  spend: (amount: number) => boolean;
  addCoins: (amount: number) => void;
  resetCoins: () => void;
}

const ChatRoom = (props: ChatRoomProps) => {
  const {
    status,
    messages,
    isPartnerTyping,
    partnerInfo,
    partnerLeft,
    initiateChat,
    startMatching,
    sendMessage,
    setTyping,
    disconnect,
    findNew,
    reportUser,
    userProfile
  } = props;

  const { registerUser, unregisterUser, refreshCount } = useOnlineUsers();
  const { savedProfile, isLoaded, saveProfile } = useProfileStorage();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [showAboutMe, setShowAboutMe] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isPartnerTyping]);

  useEffect(() => {
    if (status === 'connected' && partnerInfo) {
      toast.success(`You're now connected with ${partnerInfo.name} from ${partnerInfo.location}!`);
    }
  }, [status, partnerInfo]);

  useEffect(() => {
    if (partnerLeft) {
      toast.info("Your partner has left the chat.");
    }
  }, [partnerLeft]);
  const handleStartChat = () => {
    if (isLoaded && savedProfile) {
      // Skip profile form, use saved profile
      handleProfileSubmit(savedProfile);
    } else {
      // Show profile form
      initiateChat();
    }
  };

  const handleProfileSubmit = async (profile: UserProfile) => {
    // Save the profile
    saveProfile(profile);

    // Ensure the user is registered as online before joining the waiting queue
    // Charge coins for selecting a gender-restricted preference
    const cost = profile.lookingFor === 'male' || profile.lookingFor === 'female' ? 10 : 0;
    if (cost > 0) {
      if (!props.spend(cost)) {
        toast.error(`Not enough coins. ${cost} coins required to choose this option.`);
        return;
      }
      toast.success(`Charged ${cost} coins`);
    }

    // Ensure the user is registered as online before joining the waiting queue
    try {
      await registerUser(profile.name, profile.location, profile.gender, profile.lookingFor);
      // refresh displayed count immediately
      try {
        await refreshCount();
      } catch (e) {
        // ignore
      }
    } catch (e) {
      // Non-fatal: still attempt to start matching
      console.warn('Failed to register online user', e);
    }

    await startMatching(profile);
  };

  const handleEditProfile = async (profile: UserProfile) => {
    // Save and start matching immediately
    saveProfile(profile);
    setShowAboutMe(false);
    setEditingProfile(false);
    
    // Start the matching process with the updated profile
    await handleProfileSubmit(profile);
  };

  const handleSendMessage = async (text: string) => {
    await sendMessage(text);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    await setTyping(false);
  };

  const handleTyping = useCallback(() => {
    setTyping(true);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
    }, 2000);
  }, [setTyping]);

  const handleDisconnect = async () => {
    try {
      await unregisterUser();
    } catch (e) {
      console.warn('Failed to unregister online user', e);
    }

    await disconnect();
    toast.info("You've disconnected from the chat.");
  };

  const handleReportClick = () => {
    setShowReportDialog(true);
  };

  const handleReportSubmit = async (reason: string) => {
    setShowReportDialog(false);
    await reportUser(reason);
    toast.success("Report submitted. Thank you for helping keep our community safe.");
  };

  const handleNewChat = async () => {
    if (isLoaded && savedProfile) {
      // Use saved profile, don't ask for info again
      await handleProfileSubmit(savedProfile);
    } else {
      // Fallback to findNew if no saved profile (shouldn't happen)
      findNew();
    }
  };

  // Ensure we unregister the user entry when this component unmounts
  useEffect(() => {
    return () => {
      try {
        // fire-and-forget; unregisterUser is async but we don't await in cleanup
        void unregisterUser();
      } catch (e) {
        // ignore
      }
    };
  }, [unregisterUser]);

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-background via-background to-red-900/10 rounded-2xl border border-border overflow-hidden shadow-card">
      <AnimatePresence mode="wait">
        {status === "idle" && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center h-full p-8 text-center"
          >
            <motion.div
              className="w-24 h-24 rounded-full bg-gradient-to-br from-red-600 via-red-500 to-red-400 flex items-center justify-center mb-6 shadow-lg"
              animate={{ 
                scale: [1, 1.08, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Sparkles className="w-12 h-12 text-white" />
            </motion.div>
            <h2 className="text-3xl font-bold mb-2 bg-gradient-to-r from-red-600 via-red-500 to-red-400 bg-clip-text text-transparent">
              Ready to Connect?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-sm">
              Meet real people from around the world. Anonymous & instant.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button 
                  size="xl" 
                  onClick={handleStartChat}
                  className="bg-gradient-to-r from-red-600 via-red-500 to-red-600 hover:from-red-700 hover:via-red-600 hover:to-red-700 text-white font-semibold shadow-lg hover:shadow-xl px-10"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  Start Chatting Now
                </Button>
              </motion.div>
              {isLoaded && savedProfile && (
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button 
                    size="xl"
                    onClick={() => setShowAboutMe(true)}
                    variant="outline"
                    className="border-red-500/50 hover:bg-red-500/20 px-10"
                  >
                    <User className="w-5 h-5 mr-2" />
                    About Me & I Wanna Talk To?
                  </Button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}

        {status === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full overflow-y-auto"
          >
            <UserProfileForm onSubmit={handleProfileSubmit} />
          </motion.div>
        )}

        {status === "matching" && (
          <motion.div
            key="matching"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full"
          >
            <MatchingAnimation />
          </motion.div>
        )}

        {(status === "connected" || status === "disconnected") && (
          <motion.div
            key="chat"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col h-full"
          >
            <ChatHeader
              isConnected={status === "connected"}
              partnerName={partnerInfo?.name}
              partnerLocation={partnerInfo?.location}
              onDisconnect={handleDisconnect}
              onReport={handleReportClick}
            />
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {partnerLeft && <DisconnectNotification partnerName={partnerInfo?.name} />}
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg.content}
                  isOwn={msg.isOwn}
                  timestamp={msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                />
              ))}
              {isPartnerTyping && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </div>

            {status === "connected" ? (
              <ChatInput onSend={handleSendMessage} onTyping={handleTyping} />
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 border-t border-border"
              >
                <Button
                  size="lg"
                  className="w-full bg-gradient-to-r from-red-600 via-red-500 to-red-600 hover:from-red-700 hover:via-red-600 hover:to-red-700 text-white font-semibold"
                  onClick={handleNewChat}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Find New Stranger
                </Button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* About Me Modal */}
      <AnimatePresence>
        {showAboutMe && savedProfile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setShowAboutMe(false);
              setEditingProfile(false);
            }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card rounded-2xl border border-border p-8 max-w-sm w-full shadow-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-red-600 via-red-500 to-red-400 bg-clip-text text-transparent">
                  {editingProfile ? 'Edit Profile' : 'About Me'}
                </h3>
                <button
                  onClick={() => {
                    setShowAboutMe(false);
                    setEditingProfile(false);
                  }}
                  className="text-muted-foreground hover:text-foreground transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {editingProfile ? (
                // Edit form
                <UserProfileForm onSubmit={handleEditProfile} />
              ) : (
                // View mode
                <>
                  <div className="space-y-4 mb-6">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Name</p>
                      <p className="text-lg font-semibold text-foreground">{savedProfile.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-red-400" />
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Location</p>
                        <p className="text-lg font-semibold text-foreground">{savedProfile.location}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">I'm a</p>
                      <p className="text-lg font-semibold text-foreground capitalize">{savedProfile.gender}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-red-400" />
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-2">Looking for</p>
                        <div className="flex items-center gap-2">
                          <p className="text-lg font-semibold text-foreground capitalize">{savedProfile.lookingFor}</p>
                          {savedProfile.lookingFor !== 'everyone' && (
                            <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded">10 coins</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setEditingProfile(true)}
                      className="flex-1 px-4 py-2 rounded-lg bg-gradient-to-r from-red-600 via-red-500 to-red-600 hover:from-red-700 hover:via-red-600 hover:to-red-700 text-white font-semibold flex items-center justify-center gap-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowAboutMe(false)}
                      className="flex-1 px-4 py-2 rounded-lg border border-red-500/30 hover:bg-red-500/20 text-foreground font-semibold"
                    >
                      Close
                    </motion.button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ReportDialog
        isOpen={showReportDialog}
        onClose={() => setShowReportDialog(false)}
        onSubmit={handleReportSubmit}
      />
    </div>
  );
};

export default ChatRoom;
