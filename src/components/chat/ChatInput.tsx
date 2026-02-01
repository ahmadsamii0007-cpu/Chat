import { useState, useCallback } from "react";
import { Send, Smile } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { motion } from "framer-motion";

interface ChatInputProps {
  onSend: (message: string) => void;
  onTyping?: () => void;
  disabled?: boolean;
}

const ChatInput = ({ onSend, onTyping, disabled }: ChatInputProps) => {
  const [message, setMessage] = useState("");
  const [openEmoji, setOpenEmoji] = useState(false);

  const emojis = [
    '😀', '😂', '😍', '🥰', '😎', '🤔', '😢', '😱',
    '🎉', '🎊', '💯', '🔥', '⭐', '💪', '👍', '👏',
    '❤️', '💔', '💕', '💖', '💗', '💘', '💝', '💞',
    '🙏', '🤝', '👋', '👌', '✌️', '🤜', '🤛', '✊',
    '😘', '😻', '😻', '🐶', '🐱', '🐭', '🐹', '🐰',
    '🍎', '🍌', '🍕', '🍔', '🍟', '🌮', '☕', '🍺'
  ];

  const handleEmojiClick = (emoji: string) => {
    setMessage(prev => prev + emoji);
    setOpenEmoji(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSend(message.trim());
      setMessage("");
    }
  };

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    if (e.target.value && onTyping) {
      onTyping();
    }
  }, [onTyping]);

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="flex items-center gap-2 p-4 bg-card border-t border-border"
    >
      <Popover open={openEmoji} onOpenChange={setOpenEmoji}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-xl hover:bg-red-500/20"
            disabled={disabled}
          >
            <Smile className="h-5 w-5 text-red-400" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-3">
          <div className="grid grid-cols-8 gap-2">
            {emojis.map((emoji) => (
              <motion.button
                key={emoji}
                type="button"
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleEmojiClick(emoji)}
                className="text-2xl hover:bg-red-500/20 p-2 rounded-lg transition-colors"
              >
                {emoji}
              </motion.button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <input
        type="text"
        value={message}
        onChange={handleChange}
        placeholder="Type a message..."
        disabled={disabled}
        className="flex-1 bg-input border border-border rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all duration-200"
      />
      <Button
        type="submit"
        variant="hero"
        size="icon"
        disabled={!message.trim() || disabled}
        className="h-10 w-10 rounded-xl"
      >
        <Send className="h-5 w-5" />
      </Button>
    </motion.form>
  );
};

export default ChatInput;
