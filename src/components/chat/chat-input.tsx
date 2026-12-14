"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ChatInput({
  value,
  onChange,
  onSend,
  disabled,
  busy,
  placeholder = "Describe the role and market you want to research...",
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  busy?: boolean;
  placeholder?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [value]);

  return (
    <div className="border-t border-white/10 bg-black/80 px-4 py-4 backdrop-blur-xl sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2 rounded-xl border border-white/15 bg-white/[0.035] p-2 shadow-[0_0_0_1px_rgba(255,255,255,0.02)] transition-colors focus-within:border-white/35">
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (!disabled && !busy && value.trim()) onSend();
              }
            }}
            placeholder={placeholder}
            rows={1}
            disabled={disabled || busy}
            className="max-h-40 min-h-9 resize-none border-0 bg-transparent px-2 py-1.5 text-sm leading-6 text-white shadow-none placeholder:text-white/30 focus-visible:border-0 focus-visible:ring-0 disabled:opacity-40"
          />
          <Button
            type="button"
            size="icon"
            onClick={onSend}
            disabled={disabled || busy || !value.trim()}
            className="size-9 shrink-0 rounded-lg bg-white text-black hover:bg-white/80 disabled:bg-white/20 disabled:text-black/50"
            aria-label="Send message"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ArrowUp className="size-4" />
            )}
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/30">
            Enter to send · Shift + Enter for new line
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/30">
            Human-in-the-loop
          </p>
        </div>
      </div>
    </div>
  );
}
