'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Bot } from 'lucide-react';

function formatMessageTime(iso) {
  if (!iso) {
    return '';
  }
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatTranscript({
  messages = [],
  isProcessing = false,
  onSelectFollowUp,
  className = '',
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isProcessing]);

  return (
    <div className={`space-y-3 overflow-y-auto ${className}`}>
      {messages.length === 0 && !isProcessing ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#B7C8E1] bg-[#F4F8FC] p-5 text-center">
          <Bot className="h-7 w-7 text-[#134074]" />
          <p className="mt-2 text-xs font-semibold text-[#0B2545]">
            Start a Voice or Text Demo Conversation
          </p>
          <p className="mt-1 text-[11px] text-[#38485D]">
            Tap a suggested prompt above, click the microphone, or type below. Demo responses use sample data only.
          </p>
        </div>
      ) : (
        messages.map((msg) => {
          const isUser = msg.sender === 'USER';
          const isTool = msg.sender === 'TOOL';

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#0B2545] text-white'
                    : isTool
                      ? 'border border-[#5B9BD5] bg-[#CFE5FF]/50 font-medium text-[#0B2545]'
                      : 'border border-[#B7C8E1] bg-[#EAF1FF] text-[#0B1C30]'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-3 text-[10px] font-bold uppercase opacity-75">
                  <span>{isUser ? 'You' : isTool ? 'Tool' : 'AQUANEX AI'}</span>
                  <span className="tabular-nums font-mono">{formatMessageTime(msg.timestamp)}</span>
                </div>

                <p>{msg.transcript}</p>

                {msg.summaryCard && (
                  <div className="mt-2.5 rounded-lg border border-[#B7C8E1] bg-white p-2.5 text-[#0B1C30]">
                    <p className="text-[11px] font-bold text-[#0B2545]">
                      {msg.summaryCard.title}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[11px] text-[#38485D]">
                      {msg.summaryCard.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5B9BD5]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    {msg.summaryCard.routeHref && (
                      <Link
                        href={msg.summaryCard.routeHref}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#134074] hover:underline"
                      >
                        {msg.summaryCard.routeLabel || 'Open Section'}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                )}

                {Array.isArray(msg.followUps) && msg.followUps.length > 0 && onSelectFollowUp && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.followUps.map((fq) => (
                      <button
                        key={fq}
                        type="button"
                        onClick={() => onSelectFollowUp(fq)}
                        className="rounded-lg border border-[#B7C8E1] bg-white px-2 py-1 text-[10px] font-semibold text-[#134074] hover:bg-[#D5E3FF]"
                      >
                        {fq}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {isProcessing && (
        <div className="flex items-start">
          <div className="rounded-xl border border-[#B7C8E1] bg-[#EAF1FF] px-3.5 py-2.5 text-xs text-[#0B2545]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#0B2545]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#134074] [animation-delay:0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#5B9BD5] [animation-delay:0.3s]" />
              <span className="ml-1">Preparing sample response...</span>
            </span>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
